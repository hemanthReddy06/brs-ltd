import {
  WEEKDAYS,
  splitGrossVat,
  type Booking,
  type BookingStatus,
  type Customer,
  type Payment,
  type User,
  type Vehicle,
} from '@brs/shared-types';
import {
  capacityUpdateSchema,
  closureSchema,
  createServiceSchema,
  formatIssues,
  hoursUpdateSchema,
  manualBookingSchema,
  onlineBookingSchema,
  personSchema,
  referenceLookupSchema,
  registerSchema,
  signInSchema,
  vehicleInputSchema,
  workshopProfileSchema,
  workshopServiceUpdateSchema,
} from '@brs/validation';
import { z } from 'zod';
import {
  buildSlots,
  dateIsClosed,
  listCandidateDates,
  occupiedUnits,
  type TimeSlot,
} from './domain/capacity.ts';
import {
  addLocalDays,
  formatDisplayDate,
  isoWeekday,
  localDate,
  parseClock,
  todayInZone,
  zonedLocalToUtc,
} from './domain/time.ts';
import { canAdministratorTransition } from './domain/transitions.ts';
import { ApiError } from './errors.ts';
import {
  createId,
  createPublicReference,
  hashPassword,
  sha256,
} from './hash.ts';
import type { DemoDatabase } from './persistence/database.ts';
import type { SessionPort } from './persistence/session.ts';
import type { DemoStore } from './persistence/store.ts';
import {
  toBookingView,
  vehicleLabel,
  type AuditView,
  type BookingView,
  type CatalogueCategory,
  type CatalogueService,
  type CustomerSummary,
  type DashboardSummary,
  type DateAvailability,
  type Quote,
  type QuoteLine,
  type SessionUser,
  type VehicleView,
  type WorkshopProfile,
} from './views.ts';

const DEMO_PROVIDER = 'demo';

export const DEMO_ACCOUNTS = {
  administrator: {
    email: 'admin@brsconnect.example',
    password: 'Workshop-demo-1',
  },
  customer: {
    email: 'james.whitfield@example.com',
    password: 'Customer-demo-1',
  },
} as const;

export type DemoClientOptions = {
  store: DemoStore;
  session: SessionPort;
  now?: () => Date;
  latencyMs?: number;
};

function parse<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value);
  if (!result.success)
    throw new ApiError('validation', formatIssues(result.error));
  return result.data;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function sweep(db: DemoDatabase, now: Date): void {
  for (const reservation of db.reservations) {
    if (reservation.status !== 'held' || !reservation.expiresAt) continue;
    if (new Date(reservation.expiresAt).getTime() > now.getTime()) continue;
    const booking = db.bookings.find((row) => row.id === reservation.bookingId);
    if (!booking || booking.status !== 'pending_payment') continue;
    const paid = db.payments.some(
      (payment) =>
        payment.bookingId === booking.id && payment.status === 'succeeded',
    );
    if (paid) continue;
    const stamp = now.toISOString();
    reservation.status = 'expired';
    reservation.expiresAt = null;
    reservation.updatedAt = stamp;
    booking.status = 'expired';
    booking.expiredAt = stamp;
    booking.updatedAt = stamp;
    db.bookingStatusHistory.push({
      id: createId(),
      bookingId: booking.id,
      fromStatus: 'pending_payment',
      toStatus: 'expired',
      actorType: 'system',
      actorUserId: null,
      reason: 'Hold lapsed',
      createdAt: stamp,
    });
    for (const payment of db.payments) {
      if (
        payment.bookingId === booking.id &&
        payment.method === 'online' &&
        payment.status === 'pending'
      ) {
        payment.status = 'cancelled';
        payment.cancelledAt = stamp;
        payment.updatedAt = stamp;
      }
    }
  }
}

function activeWorkshop(db: DemoDatabase) {
  const workshop = db.workshops.find((row) => row.isActive);
  if (!workshop)
    throw new ApiError('workshop_missing', 'No workshop is available.');
  return workshop;
}

function buildQuote(
  db: DemoDatabase,
  workshopId: string,
  ids: string[],
): Quote {
  if (new Set(ids).size !== ids.length) {
    throw new ApiError('validation', 'Each service can only be added once.');
  }
  const lines: QuoteLine[] = [];
  for (const id of ids) {
    const row = db.workshopServices.find(
      (service) => service.id === id && service.workshopId === workshopId,
    );
    const service = row
      ? db.services.find((item) => item.id === row.serviceId)
      : undefined;
    const category = service
      ? db.serviceCategories.find((item) => item.id === service.categoryId)
      : undefined;
    if (!row?.isEnabled || !service?.isActive || !category?.isActive) {
      throw new ApiError(
        'service_unavailable',
        'One of the selected services is no longer available.',
      );
    }
    const split = splitGrossVat(row.grossPricePence, row.vatRateBps);
    lines.push({
      workshopServiceId: row.id,
      serviceId: service.id,
      serviceName: service.name,
      categoryName: category.name,
      durationMinutes: row.durationMinutes,
      grossPence: split.grossPence,
      netPence: split.netPence,
      vatPence: split.vatPence,
      vatRateBps: row.vatRateBps,
    });
  }
  return {
    lines,
    totalGrossPence: lines.reduce((sum, line) => sum + line.grossPence, 0),
    totalNetPence: lines.reduce((sum, line) => sum + line.netPence, 0),
    totalVatPence: lines.reduce((sum, line) => sum + line.vatPence, 0),
    durationMinutes: lines.reduce((sum, line) => sum + line.durationMinutes, 0),
    currency: 'GBP',
  };
}

function slotsFor(
  db: DemoDatabase,
  date: string,
  workshopServiceIds: string[],
  now: Date,
): TimeSlot[] {
  const workshop = activeWorkshop(db);
  const quote = buildQuote(db, workshop.id, workshopServiceIds);
  if (
    dateIsClosed(date, db.workshopHours, db.workshopClosures, workshop.timezone)
  ) {
    return [];
  }
  const weekday = isoWeekday(date, workshop.timezone);
  const hours = db.workshopHours.find((row) => row.isoWeekday === weekday);
  if (!hours?.opensAt || !hours.closesAt) return [];
  return buildSlots({
    date,
    timeZone: workshop.timezone,
    opensAt: hours.opensAt,
    closesAt: hours.closesAt,
    intervalMinutes: workshop.appointmentIntervalMinutes,
    durationMinutes: quote.durationMinutes,
    capacity: workshop.concurrentVehicleCapacity,
    reservations: db.reservations.filter(
      (row) => row.workshopId === workshop.id,
    ),
    now,
  });
}

function catalogueService(
  db: DemoDatabase,
  workshopServiceId: string,
): CatalogueService | undefined {
  const row = db.workshopServices.find((item) => item.id === workshopServiceId);
  if (!row) return undefined;
  const service = db.services.find((item) => item.id === row.serviceId);
  const category = service
    ? db.serviceCategories.find((item) => item.id === service.categoryId)
    : undefined;
  if (!service || !category) return undefined;
  const split = splitGrossVat(row.grossPricePence, row.vatRateBps);
  return {
    serviceId: service.id,
    workshopServiceId: row.id,
    categoryId: category.id,
    categoryName: category.name,
    categorySlug: category.slug,
    categoryActive: category.isActive,
    name: service.name,
    slug: service.slug,
    description: service.description,
    durationMinutes: row.durationMinutes,
    grossPricePence: row.grossPricePence,
    netPence: split.netPence,
    vatPence: split.vatPence,
    vatRateBps: row.vatRateBps,
    isEnabled: row.isEnabled,
  };
}

function categories(
  db: DemoDatabase,
  includeHidden: boolean,
): CatalogueCategory[] {
  const workshop = activeWorkshop(db);
  return db.serviceCategories
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .filter((category) => includeHidden || category.isActive)
    .map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      isActive: category.isActive,
      services: db.services
        .filter((service) => service.categoryId === category.id)
        .filter((service) => includeHidden || service.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .flatMap((service) => {
          const row = db.workshopServices.find(
            (item) =>
              item.serviceId === service.id && item.workshopId === workshop.id,
          );
          if (!row) return [];
          const view = catalogueService(db, row.id);
          if (!view || (!includeHidden && !view.isEnabled)) return [];
          return [view];
        }),
    }))
    .filter((category) => includeHidden || category.services.length > 0);
}

function viewBooking(db: DemoDatabase, booking: Booking): BookingView {
  return toBookingView(db, booking, activeWorkshop(db).timezone);
}

function snapshotCustomer(customer: Customer) {
  return {
    customerGivenName: customer.givenName,
    customerFamilyName: customer.familyName,
    customerEmail: customer.email,
    customerPhone: customer.phone,
  };
}

function snapshotVehicle(vehicle: Vehicle) {
  return {
    vehicleRegistrationNumber: vehicle.registrationNumber,
    vehicleMake: vehicle.make,
    vehicleModel: vehicle.model,
    vehicleColour: vehicle.colour,
    vehicleYear: vehicle.year,
  };
}

function toVehicleView(vehicle: Vehicle): VehicleView {
  return {
    id: vehicle.id,
    registrationNumber: vehicle.registrationNumber ?? '',
    make: vehicle.make,
    model: vehicle.model,
    colour: vehicle.colour,
    year: vehicle.year,
    label: vehicleLabel(vehicle),
  };
}

function insertBooking(
  db: DemoDatabase,
  input: {
    now: Date;
    quote: Quote;
    slot: TimeSlot;
    customer: Customer;
    vehicle: Vehicle;
    source: 'online' | 'admin';
    adminId: string | null;
    status: BookingStatus;
    notes: string | null;
    holdMinutes: number;
  },
): Booking {
  const workshop = activeWorkshop(db);
  const used = occupiedUnits(
    db.reservations.filter((row) => row.workshopId === workshop.id),
    input.slot.startsAt,
    input.slot.endsAt,
    input.now,
  );
  if (used + 1 > workshop.concurrentVehicleCapacity) {
    throw new ApiError(
      'slot_unavailable',
      'That time is no longer available. Choose another.',
    );
  }
  const stamp = input.now.toISOString();
  const booking: Booking = {
    id: createId(),
    publicReference: createPublicReference(),
    workshopId: workshop.id,
    customerId: input.customer.id,
    vehicleId: input.vehicle.id,
    createdByUserId: input.source === 'admin' ? input.adminId : null,
    status: input.status,
    source: input.source,
    ...snapshotCustomer(input.customer),
    ...snapshotVehicle(input.vehicle),
    currency: 'GBP',
    totalGrossPence: input.quote.totalGrossPence,
    totalNetPence: input.quote.totalNetPence,
    totalVatPence: input.quote.totalVatPence,
    startsAt: input.slot.startsAt,
    endsAt: input.slot.endsAt,
    notes: input.notes,
    confirmedAt: input.status === 'confirmed' ? stamp : null,
    completedAt: null,
    cancelledAt: null,
    expiredAt: null,
    createdAt: stamp,
    updatedAt: stamp,
  };
  db.bookings.push(booking);
  for (const line of input.quote.lines) {
    db.bookingItems.push({
      id: createId(),
      bookingId: booking.id,
      serviceId: line.serviceId,
      workshopServiceId: line.workshopServiceId,
      serviceName: line.serviceName,
      categoryName: line.categoryName,
      durationMinutes: line.durationMinutes,
      currency: 'GBP',
      grossPence: line.grossPence,
      netPence: line.netPence,
      vatPence: line.vatPence,
      vatRateBps: line.vatRateBps,
      createdAt: stamp,
    });
  }
  db.bookingStatusHistory.push({
    id: createId(),
    bookingId: booking.id,
    fromStatus: null,
    toStatus: input.status,
    actorType: input.source === 'admin' ? 'administrator' : 'customer',
    actorUserId: input.adminId,
    reason: input.source === 'admin' ? 'Manual booking' : 'Online checkout',
    createdAt: stamp,
  });
  db.reservations.push({
    id: createId(),
    workshopId: workshop.id,
    bookingId: booking.id,
    startsAt: input.slot.startsAt,
    endsAt: input.slot.endsAt,
    status: input.status === 'pending_payment' ? 'held' : 'confirmed',
    expiresAt:
      input.status === 'pending_payment'
        ? new Date(
            input.now.getTime() + input.holdMinutes * 60_000,
          ).toISOString()
        : null,
    capacityUnits: 1,
    createdAt: stamp,
    updatedAt: stamp,
  });
  return booking;
}

function audit(
  db: DemoDatabase,
  actorUserId: string,
  action: string,
  entityType: string,
  entityId: string,
  workshopId: string,
  metadata: Record<string, unknown>,
  now: Date,
): void {
  db.auditLogs.push({
    id: createId(),
    occurredAt: now.toISOString(),
    actorUserId,
    actorType: 'administrator',
    action,
    entityType,
    entityId,
    workshopId,
    metadata,
  });
}

function todayCopy(db: DemoDatabase, now: Date): string {
  const workshop = activeWorkshop(db);
  const today = todayInZone(workshop.timezone, now);
  const weekday = isoWeekday(today, workshop.timezone);
  const hours = db.workshopHours.find((row) => row.isoWeekday === weekday);
  const closed =
    dateIsClosed(
      today,
      db.workshopHours,
      db.workshopClosures,
      workshop.timezone,
    ) ||
    !hours ||
    hours.isClosed ||
    !hours.opensAt ||
    !hours.closesAt;
  if (closed || !hours?.opensAt || !hours.closesAt) return 'Closed today';
  const opens = zonedLocalToUtc(today, hours.opensAt, workshop.timezone);
  const closes = zonedLocalToUtc(today, hours.closesAt, workshop.timezone);
  if (!opens || !closes) return 'Closed today';
  if (now.getTime() < opens.getTime()) return `Opens today at ${hours.opensAt}`;
  if (now.getTime() >= closes.getTime()) return 'Closed for today';
  return `Open today until ${hours.closesAt}`;
}

function workshopProfile(db: DemoDatabase, now: Date): WorkshopProfile {
  const workshop = activeWorkshop(db);
  return {
    id: workshop.id,
    name: workshop.name,
    slug: workshop.slug,
    addressLine1: workshop.addressLine1,
    addressLine2: workshop.addressLine2,
    city: workshop.city,
    postcode: workshop.postcode,
    phone: workshop.phone,
    email: workshop.email,
    timezone: workshop.timezone,
    concurrentVehicleCapacity: workshop.concurrentVehicleCapacity,
    appointmentIntervalMinutes: workshop.appointmentIntervalMinutes,
    reservationHoldMinutes: workshop.reservationHoldMinutes,
    todayLabel: todayCopy(db, now),
    hours: WEEKDAYS.map((day) => {
      const row = db.workshopHours.find((hour) => hour.isoWeekday === day.iso);
      return {
        isoWeekday: day.iso,
        label: day.label,
        isClosed: row?.isClosed ?? true,
        opensAt: row?.opensAt ?? null,
        closesAt: row?.closesAt ?? null,
      };
    }),
    closures: db.workshopClosures
      .filter((row) => row.workshopId === workshop.id)
      .map((row) => ({
        id: row.id,
        startsOn: row.startsOn,
        endsOn: row.endsOn,
        reason: row.reason,
      })),
  };
}

export function createDemoClient(options: DemoClientOptions) {
  const now = options.now ?? (() => new Date());
  const latencyMs = options.latencyMs ?? 180;
  const { store, session } = options;
  let queue: Promise<void> = Promise.resolve();

  function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = queue.then(task);
    queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  async function read(): Promise<DemoDatabase> {
    return enqueue(async () => {
      const db = structuredClone(await store.load());
      const before = JSON.stringify(db);
      sweep(db, now());
      if (JSON.stringify(db) !== before) store.save(db);
      return store.load();
    });
  }

  async function write<T>(
    task: (db: DemoDatabase) => T | Promise<T>,
  ): Promise<T> {
    return enqueue(async () => {
      const db = structuredClone(await store.load());
      const before = JSON.stringify(db);
      sweep(db, now());
      const result = await task(db);
      if (JSON.stringify(db) !== before) store.save(db);
      return result;
    });
  }

  async function userFromSession(db: DemoDatabase): Promise<User | null> {
    const token = session.getToken();
    if (!token) return null;
    const tokenHash = await sha256(token);
    const row = db.sessions.find(
      (item) =>
        item.tokenHash === tokenHash &&
        !item.revokedAt &&
        new Date(item.expiresAt).getTime() > now().getTime(),
    );
    if (!row) return null;
    return (
      db.users.find(
        (user) => user.id === row.userId && user.status === 'active',
      ) ?? null
    );
  }

  async function requireAdmin(db: DemoDatabase): Promise<User> {
    const user = await userFromSession(db);
    if (!user || user.role !== 'administrator') {
      throw new ApiError(
        'forbidden',
        'Sign in as an administrator to continue.',
      );
    }
    return user;
  }

  function sessionUser(db: DemoDatabase, user: User): SessionUser {
    const customer = db.customers.find(
      (row) => row.userId === user.id && !row.anonymisedAt,
    );
    return {
      id: user.id,
      role: user.role,
      email: user.email ?? '',
      givenName: user.givenName ?? '',
      familyName: user.familyName ?? '',
      customerId: customer?.id ?? null,
    };
  }

  function remember(reference: string, email: string): void {
    const grants = session
      .getGrants()
      .filter((grant) => grant.reference !== reference)
      .concat({ reference, email: email.toLowerCase() })
      .slice(-20);
    session.setGrants(grants);
  }

  function canRead(
    db: DemoDatabase,
    booking: Booking,
    user: User | null,
    email?: string,
  ): boolean {
    if (user?.role === 'administrator') return true;
    const snapshot = booking.customerEmail?.toLowerCase() ?? '';
    if (email && snapshot === email.toLowerCase()) return true;
    if (
      session
        .getGrants()
        .some(
          (grant) =>
            grant.reference === booking.publicReference &&
            grant.email === snapshot,
        )
    ) {
      return true;
    }
    if (user?.role === 'customer') {
      const customer = db.customers.find((row) => row.userId === user.id);
      if (customer?.id === booking.customerId) return true;
    }
    return false;
  }

  async function pause(): Promise<void> {
    if (latencyMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, latencyMs));
    }
  }

  function findSlot(
    db: DemoDatabase,
    startsAt: string,
    serviceIds: string[],
  ): TimeSlot {
    const workshop = activeWorkshop(db);
    const date = localDate(startsAt, workshop.timezone);
    const slot = slotsFor(db, date, serviceIds, now()).find(
      (item) =>
        new Date(item.startsAt).getTime() === new Date(startsAt).getTime(),
    );
    if (!slot) {
      throw new ApiError(
        'slot_unavailable',
        'That time is no longer available. Choose another.',
      );
    }
    return slot;
  }

  function addVehicle(
    db: DemoDatabase,
    customerId: string,
    input: {
      registrationNumber: string;
      make: string | null;
      model: string | null;
      colour: string | null;
      year: number | null;
    },
  ): Vehicle {
    const existing = db.vehicles.find(
      (vehicle) =>
        vehicle.customerId === customerId &&
        vehicle.registrationNumber === input.registrationNumber &&
        !vehicle.anonymisedAt,
    );
    if (existing) return existing;
    const stamp = now().toISOString();
    const vehicle: Vehicle = {
      id: createId(),
      customerId,
      registrationNumber: input.registrationNumber,
      make: input.make,
      model: input.model,
      colour: input.colour,
      year: input.year,
      anonymisedAt: null,
      createdAt: stamp,
      updatedAt: stamp,
    };
    db.vehicles.push(vehicle);
    return vehicle;
  }

  function addCustomer(
    db: DemoDatabase,
    input: {
      userId: string | null;
      givenName: string;
      familyName: string;
      email: string;
      phone: string;
    },
  ): Customer {
    const stamp = now().toISOString();
    const customer: Customer = {
      id: createId(),
      userId: input.userId,
      givenName: input.givenName,
      familyName: input.familyName,
      email: input.email,
      phone: input.phone,
      anonymisedAt: null,
      createdAt: stamp,
      updatedAt: stamp,
    };
    db.customers.push(customer);
    return customer;
  }

  async function openSession(
    db: DemoDatabase,
    user: User,
  ): Promise<SessionUser> {
    const token = crypto.randomUUID();
    const stamp = now().toISOString();
    db.sessions.push({
      id: createId(),
      userId: user.id,
      tokenHash: await sha256(token),
      expiresAt: new Date(now().getTime() + 12 * 60 * 60_000).toISOString(),
      revokedAt: null,
      createdAt: stamp,
    });
    session.setToken(token);
    return sessionUser(db, user);
  }

  return {
    subscribe(listener: () => void) {
      return store.subscribe(listener);
    },
    auth: {
      async signIn(input: unknown): Promise<SessionUser> {
        await pause();
        const credentials = parse(signInSchema, input);
        return write(async (db) => {
          const user = db.users.find(
            (row) => row.email === credentials.email && row.status === 'active',
          );
          const hash = await hashPassword(credentials.password);
          if (!user?.passwordHash || user.passwordHash !== hash) {
            throw new ApiError(
              'invalid_login',
              'Those sign-in details were not recognised.',
            );
          }
          return openSession(db, user);
        });
      },
      async register(input: unknown): Promise<SessionUser> {
        await pause();
        const details = parse(registerSchema, input);
        return write(async (db) => {
          if (db.users.some((user) => user.email === details.email)) {
            throw new ApiError(
              'email_in_use',
              'An account already uses this email. Sign in instead.',
            );
          }
          const stamp = now().toISOString();
          const user: User = {
            id: createId(),
            role: 'customer',
            status: 'active',
            email: details.email,
            passwordHash: await hashPassword(details.password),
            givenName: details.givenName,
            familyName: details.familyName,
            anonymisedAt: null,
            createdAt: stamp,
            updatedAt: stamp,
          };
          db.users.push(user);
          addCustomer(db, { ...details, userId: user.id });
          return openSession(db, user);
        });
      },
      async signOut(): Promise<void> {
        await pause();
        await write(async (db) => {
          const token = session.getToken();
          if (!token) return;
          const tokenHash = await sha256(token);
          const row = db.sessions.find(
            (item) => item.tokenHash === tokenHash && !item.revokedAt,
          );
          if (row) row.revokedAt = now().toISOString();
          session.setToken(null);
        });
      },
      async current(): Promise<SessionUser | null> {
        await pause();
        const db = await read();
        const user = await userFromSession(db);
        if (!user) session.setToken(null);
        return user ? sessionUser(db, user) : null;
      },
      async updateProfile(input: unknown): Promise<SessionUser> {
        await pause();
        const details = parse(personSchema, input);
        return write(async (db) => {
          const user = await userFromSession(db);
          if (!user || user.role !== 'customer') {
            throw new ApiError('forbidden', 'Sign in to update your details.');
          }
          if (details.email !== user.email) {
            throw new ApiError(
              'validation',
              'Email is the sign-in name and cannot be changed here.',
            );
          }
          const stamp = now().toISOString();
          user.givenName = details.givenName;
          user.familyName = details.familyName;
          user.updatedAt = stamp;
          const customer = db.customers.find(
            (row) => row.userId === user.id && !row.anonymisedAt,
          );
          if (!customer)
            throw new ApiError('not_found', 'Customer profile was not found.');
          customer.givenName = details.givenName;
          customer.familyName = details.familyName;
          customer.phone = details.phone;
          customer.updatedAt = stamp;
          return sessionUser(db, user);
        });
      },
    },
    workshops: {
      async getPrimary(): Promise<WorkshopProfile> {
        await pause();
        return workshopProfile(await read(), now());
      },
    },
    catalogue: {
      async listPublic(): Promise<CatalogueCategory[]> {
        await pause();
        return categories(await read(), false);
      },
      async listAdmin(): Promise<CatalogueCategory[]> {
        await pause();
        const db = await read();
        await requireAdmin(db);
        return categories(db, true);
      },
      async getBySlug(slug: string): Promise<CatalogueService> {
        await pause();
        const db = await read();
        const service = db.services.find(
          (item) => item.slug === slug && item.isActive,
        );
        const row = service
          ? db.workshopServices.find(
              (item) => item.serviceId === service.id && item.isEnabled,
            )
          : undefined;
        const view = row ? catalogueService(db, row.id) : undefined;
        if (!view?.isEnabled || !view.categoryActive) {
          throw new ApiError('not_found', 'That service is not available.');
        }
        return view;
      },
      async quote(workshopServiceIds: string[]): Promise<Quote> {
        await pause();
        const db = await read();
        return buildQuote(db, activeWorkshop(db).id, workshopServiceIds);
      },
      async updateService(input: unknown): Promise<CatalogueService> {
        await pause();
        const details = parse(workshopServiceUpdateSchema, input);
        return write(async (db) => {
          const admin = await requireAdmin(db);
          const row = db.workshopServices.find(
            (item) => item.id === details.workshopServiceId,
          );
          const service = row
            ? db.services.find((item) => item.id === row.serviceId)
            : undefined;
          if (!row || !service)
            throw new ApiError('not_found', 'Service was not found.');
          const before = {
            name: service.name,
            description: service.description,
            grossPricePence: row.grossPricePence,
            durationMinutes: row.durationMinutes,
            vatRateBps: row.vatRateBps,
            isEnabled: row.isEnabled,
          };
          const stamp = now().toISOString();
          service.name = details.name;
          service.description = details.description;
          service.updatedAt = stamp;
          row.grossPricePence = details.grossPricePence;
          row.durationMinutes = details.durationMinutes;
          row.vatRateBps = details.vatRateBps;
          row.isEnabled = details.isEnabled;
          row.updatedAt = stamp;
          audit(
            db,
            admin.id,
            'workshop_service.updated',
            'workshop_services',
            row.id,
            row.workshopId,
            { before, after: details },
            now(),
          );
          const view = catalogueService(db, row.id);
          if (!view) throw new ApiError('not_found', 'Service was not found.');
          return view;
        });
      },
      async createService(input: unknown): Promise<CatalogueService> {
        await pause();
        const details = parse(createServiceSchema, input);
        return write(async (db) => {
          const admin = await requireAdmin(db);
          const workshop = activeWorkshop(db);
          const category = db.serviceCategories.find(
            (item) => item.id === details.categoryId,
          );
          if (!category)
            throw new ApiError('not_found', 'Category was not found.');
          const stamp = now().toISOString();
          let slug = slugify(details.name);
          let suffix = 2;
          while (db.services.some((service) => service.slug === slug)) {
            slug = `${slugify(details.name)}-${suffix}`;
            suffix += 1;
          }
          const serviceId = createId();
          const workshopServiceId = createId();
          db.services.push({
            id: serviceId,
            categoryId: category.id,
            name: details.name,
            slug,
            description: details.description,
            sortOrder: db.services.filter(
              (service) => service.categoryId === category.id,
            ).length,
            isActive: true,
            createdAt: stamp,
            updatedAt: stamp,
          });
          db.workshopServices.push({
            id: workshopServiceId,
            workshopId: workshop.id,
            serviceId,
            durationMinutes: details.durationMinutes,
            grossPricePence: details.grossPricePence,
            vatRateBps: details.vatRateBps,
            isEnabled: true,
            createdAt: stamp,
            updatedAt: stamp,
          });
          audit(
            db,
            admin.id,
            'workshop_service.created',
            'workshop_services',
            workshopServiceId,
            workshop.id,
            { name: details.name, grossPricePence: details.grossPricePence },
            now(),
          );
          const view = catalogueService(db, workshopServiceId);
          if (!view) throw new ApiError('not_found', 'Service was not found.');
          return view;
        });
      },
      async setCategoryActive(
        categoryId: string,
        isActive: boolean,
      ): Promise<void> {
        await pause();
        await write(async (db) => {
          const admin = await requireAdmin(db);
          const category = db.serviceCategories.find(
            (item) => item.id === categoryId,
          );
          if (!category)
            throw new ApiError('not_found', 'Category was not found.');
          category.isActive = isActive;
          category.updatedAt = now().toISOString();
          audit(
            db,
            admin.id,
            'service_category.updated',
            'service_categories',
            category.id,
            activeWorkshop(db).id,
            { isActive },
            now(),
          );
        });
      },
    },
    availability: {
      async listDates(
        workshopServiceIds: string[],
      ): Promise<DateAvailability[]> {
        await pause();
        const db = await read();
        const workshop = activeWorkshop(db);
        return listCandidateDates(workshop.timezone, now(), 21).map((date) => {
          if (
            dateIsClosed(
              date,
              db.workshopHours,
              db.workshopClosures,
              workshop.timezone,
            )
          ) {
            return { date, state: 'closed' as const };
          }
          const open = slotsFor(db, date, workshopServiceIds, now()).length > 0;
          return { date, state: open ? ('open' as const) : ('full' as const) };
        });
      },
      async listSlots(
        date: string,
        workshopServiceIds: string[],
      ): Promise<TimeSlot[]> {
        await pause();
        return slotsFor(await read(), date, workshopServiceIds, now());
      },
    },
    customers: {
      async list(query = ''): Promise<CustomerSummary[]> {
        await pause();
        const db = await read();
        await requireAdmin(db);
        const needle = query.trim().toLowerCase();
        return db.customers
          .filter((customer) => !customer.anonymisedAt)
          .map((customer) => ({
            id: customer.id,
            givenName: customer.givenName ?? '',
            familyName: customer.familyName ?? '',
            email: customer.email ?? '',
            phone: customer.phone ?? '',
            registrations: db.vehicles
              .filter(
                (vehicle) =>
                  vehicle.customerId === customer.id && !vehicle.anonymisedAt,
              )
              .map((vehicle) => vehicle.registrationNumber ?? ''),
            bookingCount: db.bookings.filter(
              (booking) => booking.customerId === customer.id,
            ).length,
          }))
          .filter((customer) => {
            if (!needle) return true;
            const haystack = [
              customer.givenName,
              customer.familyName,
              customer.email,
              customer.phone,
              ...customer.registrations,
            ]
              .join(' ')
              .toLowerCase();
            return haystack.includes(needle);
          })
          .sort((a, b) => a.familyName.localeCompare(b.familyName, 'en-GB'));
      },
      async get(customerId: string): Promise<{
        customer: CustomerSummary;
        vehicles: VehicleView[];
        bookings: BookingView[];
      }> {
        await pause();
        const db = await read();
        const user = await userFromSession(db);
        const customer = db.customers.find(
          (row) => row.id === customerId && !row.anonymisedAt,
        );
        if (!customer)
          throw new ApiError('not_found', 'Customer was not found.');
        const allowed =
          user?.role === 'administrator' ||
          (user?.role === 'customer' && customer.userId === user.id);
        if (!allowed)
          throw new ApiError('forbidden', 'You cannot view this customer.');
        const summary: CustomerSummary = {
          id: customer.id,
          givenName: customer.givenName ?? '',
          familyName: customer.familyName ?? '',
          email: customer.email ?? '',
          phone: customer.phone ?? '',
          registrations: [],
          bookingCount: db.bookings.filter(
            (booking) => booking.customerId === customer.id,
          ).length,
        };
        return {
          customer: summary,
          vehicles: db.vehicles
            .filter(
              (vehicle) =>
                vehicle.customerId === customer.id && !vehicle.anonymisedAt,
            )
            .map(toVehicleView),
          bookings: db.bookings
            .filter((booking) => booking.customerId === customer.id)
            .sort((a, b) => b.startsAt.localeCompare(a.startsAt))
            .map((booking) => viewBooking(db, booking)),
        };
      },
    },
    vehicles: {
      async listForCustomer(customerId: string): Promise<VehicleView[]> {
        await pause();
        const db = await read();
        return db.vehicles
          .filter(
            (vehicle) =>
              vehicle.customerId === customerId && !vehicle.anonymisedAt,
          )
          .map(toVehicleView);
      },
      async add(customerId: string, input: unknown): Promise<VehicleView> {
        await pause();
        const details = parse(vehicleInputSchema, input);
        return write(async (db) => {
          const user = await userFromSession(db);
          const customer = db.customers.find(
            (row) => row.id === customerId && !row.anonymisedAt,
          );
          if (!customer)
            throw new ApiError('not_found', 'Customer was not found.');
          const allowed =
            user?.role === 'administrator' ||
            (user?.role === 'customer' && customer.userId === user.id);
          if (!allowed)
            throw new ApiError('forbidden', 'You cannot add a vehicle here.');
          return toVehicleView(addVehicle(db, customerId, details));
        });
      },
    },
    bookings: {
      async createOnline(input: unknown): Promise<BookingView> {
        await pause();
        const details = parse(onlineBookingSchema, input);
        return write(async (db) => {
          const workshop = activeWorkshop(db);
          const quote = buildQuote(db, workshop.id, details.workshopServiceIds);
          const slot = findSlot(
            db,
            details.startsAt,
            details.workshopServiceIds,
          );
          const signedIn = await userFromSession(db);
          let customer: Customer | undefined;
          let createdUser: User | null = null;
          if (signedIn?.role === 'customer') {
            if (signedIn.email !== details.customer.email) {
              throw new ApiError(
                'validation',
                'Sign out to book with a different email address.',
              );
            }
            customer = db.customers.find(
              (row) => row.userId === signedIn.id && !row.anonymisedAt,
            );
            if (!customer)
              throw new ApiError(
                'not_found',
                'Customer profile was not found.',
              );
            customer.givenName = details.customer.givenName;
            customer.familyName = details.customer.familyName;
            customer.phone = details.customer.phone;
            customer.updatedAt = now().toISOString();
          } else if (details.password) {
            if (
              db.users.some((user) => user.email === details.customer.email)
            ) {
              throw new ApiError(
                'email_in_use',
                'An account already uses this email. Sign in instead.',
              );
            }
            const stamp = now().toISOString();
            const user: User = {
              id: createId(),
              role: 'customer',
              status: 'active',
              email: details.customer.email,
              passwordHash: await hashPassword(details.password),
              givenName: details.customer.givenName,
              familyName: details.customer.familyName,
              anonymisedAt: null,
              createdAt: stamp,
              updatedAt: stamp,
            };
            db.users.push(user);
            customer = addCustomer(db, {
              ...details.customer,
              userId: user.id,
            });
            createdUser = user;
          } else {
            customer = addCustomer(db, { ...details.customer, userId: null });
          }
          if (!customer)
            throw new ApiError('not_found', 'Customer profile was not found.');
          const vehicle = addVehicle(db, customer.id, details.vehicle);
          const booking = insertBooking(db, {
            now: now(),
            quote,
            slot,
            customer,
            vehicle,
            source: 'online',
            adminId: null,
            status: 'pending_payment',
            notes: null,
            holdMinutes: workshop.reservationHoldMinutes,
          });
          const stamp = now().toISOString();
          db.payments.push({
            id: createId(),
            bookingId: booking.id,
            method: 'online',
            offlineMethod: null,
            status: 'pending',
            amountPence: booking.totalGrossPence,
            currency: 'GBP',
            provider: DEMO_PROVIDER,
            providerReference: `demo_${booking.id.replace(/-/g, '').slice(0, 12)}`,
            recordedByUserId: null,
            succeededAt: null,
            failedAt: null,
            cancelledAt: null,
            createdAt: stamp,
            updatedAt: stamp,
          });
          if (booking.customerEmail)
            remember(booking.publicReference, booking.customerEmail);
          if (createdUser) await openSession(db, createdUser);
          return viewBooking(db, booking);
        });
      },
      async createManual(input: unknown): Promise<BookingView> {
        await pause();
        const details = parse(manualBookingSchema, input);
        return write(async (db) => {
          const admin = await requireAdmin(db);
          const workshop = activeWorkshop(db);
          const quote = buildQuote(db, workshop.id, details.workshopServiceIds);
          const slot = findSlot(
            db,
            details.startsAt,
            details.workshopServiceIds,
          );
          let customer = details.customerId
            ? db.customers.find(
                (row) => row.id === details.customerId && !row.anonymisedAt,
              )
            : undefined;
          if (!customer && details.customer)
            customer = addCustomer(db, { ...details.customer, userId: null });
          if (!customer)
            throw new ApiError('validation', 'Choose or enter a customer.');
          let vehicle = details.vehicleId
            ? db.vehicles.find(
                (row) =>
                  row.id === details.vehicleId &&
                  row.customerId === customer?.id &&
                  !row.anonymisedAt,
              )
            : undefined;
          if (!vehicle && details.vehicle)
            vehicle = addVehicle(db, customer.id, details.vehicle);
          if (!vehicle)
            throw new ApiError('validation', 'Choose or enter a vehicle.');
          const booking = insertBooking(db, {
            now: now(),
            quote,
            slot,
            customer,
            vehicle,
            source: 'admin',
            adminId: admin.id,
            status: 'confirmed',
            notes: details.notes,
            holdMinutes: workshop.reservationHoldMinutes,
          });
          const stamp = now().toISOString();
          const payment: Payment = {
            id: createId(),
            bookingId: booking.id,
            method: 'offline',
            offlineMethod: details.offlineMethod,
            status: details.paymentStatus,
            amountPence: booking.totalGrossPence,
            currency: 'GBP',
            provider: null,
            providerReference: null,
            recordedByUserId: admin.id,
            succeededAt: details.paymentStatus === 'succeeded' ? stamp : null,
            failedAt: null,
            cancelledAt: null,
            createdAt: stamp,
            updatedAt: stamp,
          };
          db.payments.push(payment);
          audit(
            db,
            admin.id,
            'booking.created_manual',
            'bookings',
            booking.id,
            workshop.id,
            {
              publicReference: booking.publicReference,
              paymentStatus: details.paymentStatus,
            },
            now(),
          );
          return viewBooking(db, booking);
        });
      },
      async list(
        query = '',
        status: BookingStatus | 'all' = 'all',
      ): Promise<BookingView[]> {
        await pause();
        const db = await read();
        await requireAdmin(db);
        const needle = query.trim().toLowerCase();
        return db.bookings
          .filter((booking) => status === 'all' || booking.status === status)
          .filter((booking) => {
            if (!needle) return true;
            const haystack = [
              booking.publicReference,
              booking.customerGivenName,
              booking.customerFamilyName,
              booking.customerEmail,
              booking.vehicleRegistrationNumber,
            ]
              .join(' ')
              .toLowerCase();
            return haystack.includes(needle);
          })
          .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
          .map((booking) => viewBooking(db, booking));
      },
      async listMine(): Promise<BookingView[]> {
        await pause();
        const db = await read();
        const user = await userFromSession(db);
        if (!user || user.role !== 'customer') return [];
        const customer = db.customers.find((row) => row.userId === user.id);
        if (!customer) return [];
        return db.bookings
          .filter((booking) => booking.customerId === customer.id)
          .sort((a, b) => b.startsAt.localeCompare(a.startsAt))
          .map((booking) => viewBooking(db, booking));
      },
      async lookup(input: unknown): Promise<BookingView> {
        await pause();
        const details = parse(referenceLookupSchema, input);
        const db = await read();
        const booking = db.bookings.find(
          (row) =>
            row.publicReference.toUpperCase() ===
            details.reference.toUpperCase(),
        );
        if (
          !booking ||
          booking.customerEmail?.toLowerCase() !== details.email
        ) {
          throw new ApiError(
            'not_found',
            'No booking matched that reference and email.',
          );
        }
        remember(booking.publicReference, details.email);
        return viewBooking(db, booking);
      },
      async getKnown(reference: string): Promise<BookingView> {
        await pause();
        const db = await read();
        const user = await userFromSession(db);
        const booking = db.bookings.find(
          (row) =>
            row.publicReference.toUpperCase() ===
            reference.trim().toUpperCase(),
        );
        if (!booking || !canRead(db, booking, user)) {
          throw new ApiError('not_found', 'That booking could not be opened.');
        }
        return viewBooking(db, booking);
      },
      async getById(bookingId: string): Promise<BookingView> {
        await pause();
        const db = await read();
        const user = await userFromSession(db);
        const booking = db.bookings.find((row) => row.id === bookingId);
        if (!booking || !canRead(db, booking, user)) {
          throw new ApiError('not_found', 'That booking could not be opened.');
        }
        return viewBooking(db, booking);
      },
      async transition(
        bookingId: string,
        to: BookingStatus,
        reason?: string,
      ): Promise<BookingView> {
        await pause();
        return write(async (db) => {
          const admin = await requireAdmin(db);
          const booking = db.bookings.find((row) => row.id === bookingId);
          if (!booking)
            throw new ApiError('not_found', 'Booking was not found.');
          if (!canAdministratorTransition(booking.status, to)) {
            throw new ApiError(
              'invalid_transition',
              'That booking cannot be moved to this status.',
            );
          }
          const stamp = now().toISOString();
          const from = booking.status;
          booking.status = to;
          booking.updatedAt = stamp;
          if (to === 'completed') booking.completedAt = stamp;
          if (to === 'cancelled') booking.cancelledAt = stamp;
          db.bookingStatusHistory.push({
            id: createId(),
            bookingId: booking.id,
            fromStatus: from,
            toStatus: to,
            actorType: 'administrator',
            actorUserId: admin.id,
            reason: reason ?? null,
            createdAt: stamp,
          });
          const reservation = db.reservations.find(
            (row) => row.bookingId === booking.id,
          );
          if (to === 'cancelled' && reservation) {
            reservation.status = 'released';
            reservation.expiresAt = null;
            reservation.updatedAt = stamp;
            for (const payment of db.payments) {
              if (
                payment.bookingId === booking.id &&
                payment.status === 'pending'
              ) {
                payment.status = 'cancelled';
                payment.cancelledAt = stamp;
                payment.updatedAt = stamp;
              }
            }
            const succeeded = db.payments.find(
              (payment) =>
                payment.bookingId === booking.id &&
                payment.status === 'succeeded',
            );
            if (succeeded) {
              db.paymentExceptions.push({
                id: createId(),
                bookingId: booking.id,
                paymentId: succeeded.id,
                paymentEventId: null,
                reason: 'paid_booking_cancelled',
                status: 'open',
                resolutionNote: null,
                resolvedByUserId: null,
                createdAt: stamp,
                resolvedAt: null,
              });
            }
          }
          return viewBooking(db, booking);
        });
      },
    },
    payments: {
      async completeDemoCheckout(
        bookingId: string,
        outcome: 'succeeded' | 'failed',
        eventId: string,
      ): Promise<BookingView> {
        await pause();
        return write(async (db) => {
          const booking = db.bookings.find((row) => row.id === bookingId);
          if (!booking)
            throw new ApiError('not_found', 'Booking was not found.');
          applyProviderEvent(db, {
            bookingId,
            eventId,
            eventType:
              outcome === 'succeeded' ? 'payment_succeeded' : 'payment_failed',
            amountPence: booking.totalGrossPence,
            currency: 'GBP',
            now: now(),
          });
          const updated = db.bookings.find((row) => row.id === bookingId);
          if (!updated)
            throw new ApiError('not_found', 'Booking was not found.');
          if (updated.customerEmail)
            remember(updated.publicReference, updated.customerEmail);
          return viewBooking(db, updated);
        });
      },
      async applyProviderEvent(input: {
        bookingId: string;
        eventId: string;
        eventType: 'payment_succeeded' | 'payment_failed';
        amountPence: number;
        currency: 'GBP';
      }): Promise<BookingView> {
        await pause();
        return write(async (db) => {
          applyProviderEvent(db, { ...input, now: now() });
          const booking = db.bookings.find((row) => row.id === input.bookingId);
          if (!booking)
            throw new ApiError('not_found', 'Booking was not found.');
          return viewBooking(db, booking);
        });
      },
      async recordOffline(
        bookingId: string,
        offlineMethod: string,
      ): Promise<BookingView> {
        await pause();
        const method = offlineMethod.trim();
        if (!method)
          throw new ApiError('validation', 'Enter how the payment was taken.');
        return write(async (db) => {
          const admin = await requireAdmin(db);
          const booking = db.bookings.find((row) => row.id === bookingId);
          const payment = db.payments.find(
            (row) =>
              row.bookingId === bookingId &&
              row.method === 'offline' &&
              row.status === 'pending',
          );
          if (!booking || !payment) {
            throw new ApiError(
              'not_found',
              'There is no pending offline payment on this booking.',
            );
          }
          const stamp = now().toISOString();
          payment.status = 'succeeded';
          payment.offlineMethod = method;
          payment.succeededAt = stamp;
          payment.updatedAt = stamp;
          payment.provider = null;
          payment.providerReference = null;
          audit(
            db,
            admin.id,
            'payment.offline_recorded',
            'payments',
            payment.id,
            booking.workshopId,
            { offlineMethod: method, amountPence: payment.amountPence },
            now(),
          );
          return viewBooking(db, booking);
        });
      },
      async resolveException(exceptionId: string, note: string): Promise<void> {
        await pause();
        const resolutionNote = note.trim();
        if (!resolutionNote)
          throw new ApiError('validation', 'Enter a resolution note.');
        await write(async (db) => {
          const admin = await requireAdmin(db);
          const exception = db.paymentExceptions.find(
            (row) => row.id === exceptionId,
          );
          if (!exception || exception.status !== 'open') {
            throw new ApiError('not_found', 'That exception is not open.');
          }
          exception.status = 'resolved';
          exception.resolutionNote = resolutionNote;
          exception.resolvedByUserId = admin.id;
          exception.resolvedAt = now().toISOString();
        });
      },
    },
    dashboard: {
      async summary(): Promise<DashboardSummary> {
        await pause();
        const db = await read();
        await requireAdmin(db);
        const workshop = activeWorkshop(db);
        const today = todayInZone(workshop.timezone, now());
        const weekday = isoWeekday(today, workshop.timezone);
        const monday = addLocalDays(today, 1 - weekday);
        const weekStart = zonedLocalToUtc(monday, '00:00', workshop.timezone);
        const weekEnd = zonedLocalToUtc(
          addLocalDays(monday, 7),
          '00:00',
          workshop.timezone,
        );
        const todayBookings = db.bookings
          .filter(
            (booking) =>
              localDate(booking.startsAt, workshop.timezone) === today &&
              booking.status !== 'cancelled' &&
              booking.status !== 'expired',
          )
          .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
        const weekRevenuePence = db.payments
          .filter((payment) => {
            if (
              payment.status !== 'succeeded' ||
              !payment.succeededAt ||
              !weekStart ||
              !weekEnd
            ) {
              return false;
            }
            const taken = new Date(payment.succeededAt).getTime();
            return taken >= weekStart.getTime() && taken < weekEnd.getTime();
          })
          .reduce((sum, payment) => sum + payment.amountPence, 0);
        return {
          todayLabel: formatDisplayDate(today, workshop.timezone),
          todayAppointmentCount: todayBookings.length,
          awaitingPaymentCount: db.bookings.filter(
            (booking) => booking.status === 'pending_payment',
          ).length,
          weekRevenuePence,
          today: todayBookings.map((booking) => viewBooking(db, booking)),
        };
      },
    },
    settings: {
      async updateProfile(input: unknown): Promise<WorkshopProfile> {
        await pause();
        const details = parse(workshopProfileSchema, input);
        return write(async (db) => {
          const admin = await requireAdmin(db);
          const workshop = activeWorkshop(db);
          const before = {
            name: workshop.name,
            addressLine1: workshop.addressLine1,
            phone: workshop.phone,
          };
          Object.assign(workshop, details, { updatedAt: now().toISOString() });
          audit(
            db,
            admin.id,
            'workshop.updated',
            'workshops',
            workshop.id,
            workshop.id,
            { before, after: details },
            now(),
          );
          return workshopProfile(db, now());
        });
      },
      async updateHours(input: unknown): Promise<WorkshopProfile> {
        await pause();
        const details = parse(hoursUpdateSchema, input);
        return write(async (db) => {
          const admin = await requireAdmin(db);
          const workshop = activeWorkshop(db);
          const seen = new Set(details.days.map((day) => day.isoWeekday));
          if (seen.size !== 7)
            throw new ApiError('validation', 'Set every day of the week.');
          for (const day of details.days) {
            const opensAt = day.isClosed ? null : day.opensAt;
            const closesAt = day.isClosed ? null : day.closesAt;
            if (
              !day.isClosed &&
              (!opensAt ||
                !closesAt ||
                parseClock(opensAt) >= parseClock(closesAt))
            ) {
              throw new ApiError(
                'validation',
                'Opening time must be earlier than closing time.',
              );
            }
            const row = db.workshopHours.find(
              (hour) =>
                hour.workshopId === workshop.id &&
                hour.isoWeekday === day.isoWeekday,
            );
            if (!row)
              throw new ApiError('not_found', 'Workshop hours were not found.');
            row.isClosed = day.isClosed;
            row.opensAt = opensAt;
            row.closesAt = closesAt;
            row.updatedAt = now().toISOString();
          }
          audit(
            db,
            admin.id,
            'workshop_hours.updated',
            'workshop_hours',
            workshop.id,
            workshop.id,
            { days: details.days },
            now(),
          );
          return workshopProfile(db, now());
        });
      },
      async updateCapacity(input: unknown): Promise<WorkshopProfile> {
        await pause();
        const details = parse(capacityUpdateSchema, input);
        return write(async (db) => {
          const admin = await requireAdmin(db);
          const workshop = activeWorkshop(db);
          const before = {
            concurrentVehicleCapacity: workshop.concurrentVehicleCapacity,
            appointmentIntervalMinutes: workshop.appointmentIntervalMinutes,
            reservationHoldMinutes: workshop.reservationHoldMinutes,
          };
          Object.assign(workshop, details, { updatedAt: now().toISOString() });
          audit(
            db,
            admin.id,
            'workshop.capacity_updated',
            'workshops',
            workshop.id,
            workshop.id,
            { before, after: details },
            now(),
          );
          return workshopProfile(db, now());
        });
      },
      async addClosure(input: unknown): Promise<WorkshopProfile> {
        await pause();
        const details = parse(closureSchema, input);
        return write(async (db) => {
          const admin = await requireAdmin(db);
          const workshop = activeWorkshop(db);
          if (details.endsOn < details.startsOn) {
            throw new ApiError(
              'validation',
              'The end date cannot be before the start date.',
            );
          }
          const stamp = now().toISOString();
          const id = createId();
          db.workshopClosures.push({
            id,
            workshopId: workshop.id,
            startsOn: details.startsOn,
            endsOn: details.endsOn,
            reason: details.reason,
            createdAt: stamp,
            updatedAt: stamp,
          });
          audit(
            db,
            admin.id,
            'workshop_closure.created',
            'workshop_closures',
            id,
            workshop.id,
            details,
            now(),
          );
          return workshopProfile(db, now());
        });
      },
      async removeClosure(closureId: string): Promise<WorkshopProfile> {
        await pause();
        return write(async (db) => {
          const admin = await requireAdmin(db);
          const workshop = activeWorkshop(db);
          const index = db.workshopClosures.findIndex(
            (row) => row.id === closureId,
          );
          if (index < 0)
            throw new ApiError('not_found', 'Closure was not found.');
          db.workshopClosures.splice(index, 1);
          audit(
            db,
            admin.id,
            'workshop_closure.removed',
            'workshop_closures',
            closureId,
            workshop.id,
            {},
            now(),
          );
          return workshopProfile(db, now());
        });
      },
      async listAudit(): Promise<AuditView[]> {
        await pause();
        const db = await read();
        await requireAdmin(db);
        return db.auditLogs
          .slice()
          .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
          .slice(0, 12)
          .map((row) => ({
            id: row.id,
            occurredAt: row.occurredAt,
            action: row.action,
            summary: row.action.replaceAll('_', ' ').replaceAll('.', ' · '),
          }));
      },
    },
    demo: {
      async reset(): Promise<void> {
        await pause();
        session.setToken(null);
        session.setGrants([]);
        await store.reset(now());
      },
    },
  };
}

function applyProviderEvent(
  db: DemoDatabase,
  input: {
    bookingId: string;
    eventId: string;
    eventType: 'payment_succeeded' | 'payment_failed';
    amountPence: number;
    currency: 'GBP';
    now: Date;
  },
): void {
  const existing = db.paymentEvents.find(
    (event) =>
      event.provider === DEMO_PROVIDER &&
      event.providerEventId === input.eventId,
  );
  if (existing) return;
  const booking = db.bookings.find((row) => row.id === input.bookingId);
  const payment = [...db.payments]
    .reverse()
    .find(
      (row) => row.bookingId === input.bookingId && row.method === 'online',
    );
  const stamp = input.now.toISOString();
  const eventId = createId();
  const baseEvent = {
    id: eventId,
    provider: DEMO_PROVIDER,
    providerEventId: input.eventId,
    eventType: input.eventType,
    occurredAt: stamp,
    receivedAt: stamp,
    payload: { amountPence: input.amountPence, currency: input.currency },
  };
  if (!booking || !payment) {
    db.paymentEvents.push({
      ...baseEvent,
      paymentId: payment?.id ?? null,
      processingStatus: 'failed',
      processedAt: stamp,
      processingNote: 'Unmatched provider event',
    });
    db.paymentExceptions.push({
      id: createId(),
      bookingId: booking?.id ?? null,
      paymentId: payment?.id ?? null,
      paymentEventId: eventId,
      reason: 'unmatched_provider_event',
      status: 'open',
      resolutionNote: null,
      resolvedByUserId: null,
      createdAt: stamp,
      resolvedAt: null,
    });
    return;
  }
  if (
    input.amountPence !== booking.totalGrossPence ||
    input.currency !== booking.currency
  ) {
    db.paymentEvents.push({
      ...baseEvent,
      paymentId: payment.id,
      processingStatus: 'failed',
      processedAt: stamp,
      processingNote: 'Amount mismatch',
    });
    db.paymentExceptions.push({
      id: createId(),
      bookingId: booking.id,
      paymentId: payment.id,
      paymentEventId: eventId,
      reason: 'amount_mismatch',
      status: 'open',
      resolutionNote: null,
      resolvedByUserId: null,
      createdAt: stamp,
      resolvedAt: null,
    });
    return;
  }
  if (input.eventType === 'payment_failed') {
    if (payment.status === 'succeeded') {
      db.paymentEvents.push({
        ...baseEvent,
        paymentId: payment.id,
        processingStatus: 'ignored',
        processedAt: stamp,
        processingNote: 'Succeeded payment was not downgraded',
      });
      db.paymentExceptions.push({
        id: createId(),
        bookingId: booking.id,
        paymentId: payment.id,
        paymentEventId: eventId,
        reason: 'provider_event_conflict',
        status: 'open',
        resolutionNote: null,
        resolvedByUserId: null,
        createdAt: stamp,
        resolvedAt: null,
      });
      return;
    }
    payment.status = 'failed';
    payment.failedAt = stamp;
    payment.updatedAt = stamp;
    db.paymentEvents.push({
      ...baseEvent,
      paymentId: payment.id,
      processingStatus: 'processed',
      processedAt: stamp,
      processingNote: null,
    });
    return;
  }
  if (payment.status === 'succeeded' && booking.status === 'confirmed') {
    db.paymentEvents.push({
      ...baseEvent,
      paymentId: payment.id,
      processingStatus: 'ignored',
      processedAt: stamp,
      processingNote: 'Duplicate success',
    });
    return;
  }
  const alreadyPaid = db.payments.some(
    (row) =>
      row.bookingId === booking.id &&
      row.status === 'succeeded' &&
      row.id !== payment.id,
  );
  if (alreadyPaid) {
    db.paymentEvents.push({
      ...baseEvent,
      paymentId: payment.id,
      processingStatus: 'failed',
      processedAt: stamp,
      processingNote: 'Booking already has a succeeded payment',
    });
    db.paymentExceptions.push({
      id: createId(),
      bookingId: booking.id,
      paymentId: payment.id,
      paymentEventId: eventId,
      reason: 'duplicate_succeeded_payment',
      status: 'open',
      resolutionNote: null,
      resolvedByUserId: null,
      createdAt: stamp,
      resolvedAt: null,
    });
    return;
  }
  const workshop = activeWorkshop(db);
  const reservation = db.reservations.find(
    (row) => row.bookingId === booking.id,
  );
  const used = reservation
    ? occupiedUnits(
        db.reservations.filter((row) => row.workshopId === workshop.id),
        reservation.startsAt,
        reservation.endsAt,
        input.now,
        reservation.id,
      )
    : workshop.concurrentVehicleCapacity;
  const room = used + 1 <= workshop.concurrentVehicleCapacity;
  payment.status = 'succeeded';
  payment.succeededAt = stamp;
  payment.updatedAt = stamp;
  db.paymentEvents.push({
    ...baseEvent,
    paymentId: payment.id,
    processingStatus: 'processed',
    processedAt: stamp,
    processingNote: null,
  });
  if (!room || !reservation) {
    if (booking.status !== 'expired') {
      db.bookingStatusHistory.push({
        id: createId(),
        bookingId: booking.id,
        fromStatus: booking.status,
        toStatus: 'expired',
        actorType: 'payment_provider',
        actorUserId: null,
        reason: 'slot_unavailable_after_payment',
        createdAt: stamp,
      });
      booking.status = 'expired';
      booking.expiredAt = stamp;
      booking.updatedAt = stamp;
    }
    if (reservation) {
      reservation.status = 'expired';
      reservation.expiresAt = null;
      reservation.updatedAt = stamp;
    }
    db.paymentExceptions.push({
      id: createId(),
      bookingId: booking.id,
      paymentId: payment.id,
      paymentEventId: eventId,
      reason: 'slot_unavailable_after_payment',
      status: 'open',
      resolutionNote: null,
      resolvedByUserId: null,
      createdAt: stamp,
      resolvedAt: null,
    });
    return;
  }
  const from = booking.status;
  booking.status = 'confirmed';
  booking.confirmedAt = booking.confirmedAt ?? stamp;
  booking.expiredAt = null;
  booking.updatedAt = stamp;
  reservation.status = 'confirmed';
  reservation.expiresAt = null;
  reservation.updatedAt = stamp;
  if (from !== 'confirmed') {
    db.bookingStatusHistory.push({
      id: createId(),
      bookingId: booking.id,
      fromStatus: from,
      toStatus: 'confirmed',
      actorType: 'payment_provider',
      actorUserId: null,
      reason: from === 'expired' ? 'payment_reclaimed_expired_hold' : null,
      createdAt: stamp,
    });
  }
}

export type DemoClient = ReturnType<typeof createDemoClient>;
