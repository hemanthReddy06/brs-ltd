import { splitGrossVat, type Booking, type Payment } from '@brs/shared-types';
import {
  addLocalDays,
  isoWeekday,
  todayInZone,
  zonedLocalToUtc,
} from '../domain/time.ts';
import { createId, hashPassword } from '../hash.ts';
import { emptyDatabase, type DemoDatabase } from './database.ts';

const DEMO_VAT_BPS = 2000;
const TIME_ZONE = 'Europe/London';

type CatalogueSeed = {
  category: string;
  services: Array<{
    name: string;
    description: string;
    minutes: number;
    pence: number;
  }>;
};

const CATALOGUE: CatalogueSeed[] = [
  {
    category: 'Servicing',
    services: [
      {
        name: 'Interim service',
        description: 'Oil, oil filter and a multi-point inspection.',
        minutes: 60,
        pence: 14900,
      },
      {
        name: 'Full service',
        description:
          'Interim service plus air, cabin and fuel filters where fitted.',
        minutes: 120,
        pence: 24900,
      },
      {
        name: 'Major service',
        description: 'Full service plus spark plugs and brake fluid.',
        minutes: 180,
        pence: 36900,
      },
    ],
  },
  {
    category: 'Brakes',
    services: [
      {
        name: 'Front brake pads',
        description: 'Front pads fitted and the brakes checked.',
        minutes: 60,
        pence: 13900,
      },
      {
        name: 'Front discs and pads',
        description: 'Front discs and pads fitted and the brakes checked.',
        minutes: 90,
        pence: 26900,
      },
      {
        name: 'Rear brake pads',
        description: 'Rear pads fitted and the brakes checked.',
        minutes: 60,
        pence: 12900,
      },
    ],
  },
  {
    category: 'Tyres',
    services: [
      {
        name: 'Puncture repair',
        description: 'Repair of one puncture where the tyre is safe to repair.',
        minutes: 30,
        pence: 3000,
      },
      {
        name: 'Wheel alignment',
        description: 'Four-wheel alignment and a printout of the readings.',
        minutes: 45,
        pence: 7900,
      },
    ],
  },
  {
    category: 'Electrics',
    services: [
      {
        name: 'Battery replacement',
        description: 'Test, supply and fit a standard battery.',
        minutes: 45,
        pence: 14900,
      },
      {
        name: 'Diagnostic scan',
        description: 'Fault-code scan with a short written summary.',
        minutes: 45,
        pence: 5900,
      },
    ],
  },
  {
    category: 'Air conditioning',
    services: [
      {
        name: 'Air conditioning regas',
        description: 'Recover the remaining gas and regas the system.',
        minutes: 60,
        pence: 9900,
      },
    ],
  },
  {
    category: 'Testing',
    services: [
      {
        name: 'MOT test',
        description: 'Statutory MOT test for a car or light van.',
        minutes: 60,
        pence: 5485,
      },
    ],
  },
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function at(now: Date, minutesAgo: number): string {
  return new Date(now.getTime() - minutesAgo * 60_000).toISOString();
}

export async function createSeedDatabase(now: Date): Promise<DemoDatabase> {
  const db = emptyDatabase();
  const createdAt = at(now, 60 * 24 * 30);
  const adminHash = await hashPassword('Workshop-demo-1');
  const jamesHash = await hashPassword('Customer-demo-1');
  const adminId = createId();
  const jamesUserId = createId();
  const workshopId = createId();

  db.users.push(
    {
      id: adminId,
      role: 'administrator',
      status: 'active',
      email: 'admin@brsconnect.example',
      passwordHash: adminHash,
      givenName: 'Alex',
      familyName: 'Morgan',
      anonymisedAt: null,
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: jamesUserId,
      role: 'customer',
      status: 'active',
      email: 'james.whitfield@example.com',
      passwordHash: jamesHash,
      givenName: 'James',
      familyName: 'Whitfield',
      anonymisedAt: null,
      createdAt,
      updatedAt: createdAt,
    },
  );

  db.workshops.push({
    id: workshopId,
    name: 'BRS Connect Manchester',
    slug: 'manchester',
    addressLine1: 'Unit 4, Chester Road',
    addressLine2: 'Stretford',
    city: 'Manchester',
    postcode: 'M32 0RL',
    countryCode: 'GB',
    timezone: TIME_ZONE,
    phone: '0161 496 0120',
    email: 'hello@brsconnect.example',
    concurrentVehicleCapacity: 2,
    appointmentIntervalMinutes: 30,
    reservationHoldMinutes: 120,
    isActive: true,
    createdAt,
    updatedAt: createdAt,
  });

  const hours: Array<[number, boolean, string | null, string | null]> = [
    [1, false, '09:00', '18:00'],
    [2, false, '09:00', '18:00'],
    [3, false, '09:00', '18:00'],
    [4, false, '09:00', '18:00'],
    [5, false, '09:00', '18:00'],
    [6, false, '09:00', '14:00'],
    [7, true, null, null],
  ];
  for (const [isoWeekday, isClosed, opensAt, closesAt] of hours) {
    db.workshopHours.push({
      id: createId(),
      workshopId,
      isoWeekday,
      isClosed,
      opensAt,
      closesAt,
      createdAt,
      updatedAt: createdAt,
    });
  }

  db.workshopClosures.push({
    id: createId(),
    workshopId,
    startsOn: '2026-12-25',
    endsOn: '2026-12-25',
    reason: 'Christmas Day',
    createdAt,
    updatedAt: createdAt,
  });

  const bySlug = new Map<
    string,
    {
      serviceId: string;
      workshopServiceId: string;
      name: string;
      category: string;
      minutes: number;
      pence: number;
    }
  >();
  CATALOGUE.forEach((group, categoryIndex) => {
    const categoryId = createId();
    db.serviceCategories.push({
      id: categoryId,
      name: group.category,
      slug: slugify(group.category),
      sortOrder: categoryIndex,
      isActive: true,
      createdAt,
      updatedAt: createdAt,
    });
    group.services.forEach((service, serviceIndex) => {
      const serviceId = createId();
      const workshopServiceId = createId();
      const slug = slugify(service.name);
      db.services.push({
        id: serviceId,
        categoryId,
        name: service.name,
        slug,
        description: service.description,
        sortOrder: serviceIndex,
        isActive: true,
        createdAt,
        updatedAt: createdAt,
      });
      db.workshopServices.push({
        id: workshopServiceId,
        workshopId,
        serviceId,
        durationMinutes: service.minutes,
        grossPricePence: service.pence,
        vatRateBps: DEMO_VAT_BPS,
        isEnabled: true,
        createdAt,
        updatedAt: createdAt,
      });
      bySlug.set(slug, {
        serviceId,
        workshopServiceId,
        name: service.name,
        category: group.category,
        minutes: service.minutes,
        pence: service.pence,
      });
    });
  });

  const james = pushCustomer(db, {
    userId: jamesUserId,
    givenName: 'James',
    familyName: 'Whitfield',
    email: 'james.whitfield@example.com',
    phone: '07700 900123',
    createdAt,
  });
  const priya = pushCustomer(db, {
    userId: null,
    givenName: 'Priya',
    familyName: 'Shah',
    email: 'priya.shah@example.com',
    phone: '07700 900456',
    createdAt,
  });
  const owen = pushCustomer(db, {
    userId: null,
    givenName: 'Owen',
    familyName: 'Clarke',
    email: 'owen.clarke@example.com',
    phone: '07700 900789',
    createdAt,
  });
  const helen = pushCustomer(db, {
    userId: null,
    givenName: 'Helen',
    familyName: 'Brooks',
    email: 'helen.brooks@example.com',
    phone: '07700 900321',
    createdAt,
  });

  const jamesCar = pushVehicle(
    db,
    james,
    'BD21XKP',
    'Ford',
    'Focus',
    'Grey',
    2021,
    createdAt,
  );
  const priyaCar = pushVehicle(
    db,
    priya,
    'MA70HND',
    'Honda',
    'Civic',
    'Blue',
    2020,
    createdAt,
  );
  const owenCar = pushVehicle(
    db,
    owen,
    'CE18VXL',
    'Vauxhall',
    'Corsa',
    'White',
    2018,
    createdAt,
  );
  const helenCar = pushVehicle(
    db,
    helen,
    'RK22MNC',
    'Toyota',
    'Yaris',
    'Red',
    2022,
    createdAt,
  );

  const today = todayInZone(TIME_ZONE, now);
  const full = bySlug.get('full-service');
  const pads = bySlug.get('front-brake-pads');
  const puncture = bySlug.get('puncture-repair');
  const diagnostic = bySlug.get('diagnostic-scan');
  const alignment = bySlug.get('wheel-alignment');
  if (!full || !pads || !puncture || !diagnostic || !alignment) {
    throw new Error('Sample catalogue is incomplete.');
  }

  const past = previousOpenDate(db, today, TIME_ZONE);
  const upcoming = nextOpenDate(db, addLocalDays(today, 1), TIME_ZONE);

  addVisit(db, {
    now,
    createdAt: at(now, 60 * 24 * 4),
    reference: 'BRS-PAST01',
    workshopId,
    customerId: priya,
    vehicleId: priyaCar,
    service: puncture,
    date: past,
    time: '11:00',
    status: 'completed',
    source: 'admin',
    adminId,
    payment: 'offline-paid',
    offlineMethod: 'Card terminal',
  });
  addVisit(db, {
    now,
    createdAt: at(now, 180),
    reference: 'BRS-TD0900',
    workshopId,
    customerId: james,
    vehicleId: jamesCar,
    service: full,
    date: today,
    time: '09:00',
    status: 'confirmed',
    source: 'online',
    adminId: null,
    payment: 'online-paid',
    offlineMethod: null,
  });
  addVisit(db, {
    now,
    createdAt: at(now, 90),
    reference: 'BRS-TD0930',
    workshopId,
    customerId: priya,
    vehicleId: priyaCar,
    service: pads,
    date: today,
    time: '09:30',
    status: 'confirmed',
    source: 'admin',
    adminId,
    payment: 'offline-pending',
    offlineMethod: 'Cash',
  });
  addVisit(db, {
    now,
    createdAt: at(now, 30),
    reference: 'BRS-NEXT01',
    workshopId,
    customerId: owen,
    vehicleId: owenCar,
    service: alignment,
    date: upcoming,
    time: '10:00',
    status: 'confirmed',
    source: 'admin',
    adminId,
    payment: 'offline-paid',
    offlineMethod: 'Bank transfer',
  });
  addVisit(db, {
    now,
    createdAt: at(now, 10),
    reference: 'BRS-HOLD01',
    workshopId,
    customerId: helen,
    vehicleId: helenCar,
    service: diagnostic,
    date: upcoming,
    time: '13:00',
    status: 'pending_payment',
    source: 'online',
    adminId: null,
    payment: 'online-pending',
    offlineMethod: null,
  });

  return db;
}

function pushCustomer(
  db: DemoDatabase,
  input: {
    userId: string | null;
    givenName: string;
    familyName: string;
    email: string;
    phone: string;
    createdAt: string;
  },
): string {
  const id = createId();
  db.customers.push({
    id,
    userId: input.userId,
    givenName: input.givenName,
    familyName: input.familyName,
    email: input.email,
    phone: input.phone,
    anonymisedAt: null,
    createdAt: input.createdAt,
    updatedAt: input.createdAt,
  });
  return id;
}

function pushVehicle(
  db: DemoDatabase,
  customerId: string,
  registration: string,
  make: string,
  model: string,
  colour: string,
  year: number,
  createdAt: string,
): string {
  const id = createId();
  db.vehicles.push({
    id,
    customerId,
    registrationNumber: registration,
    make,
    model,
    colour,
    year,
    anonymisedAt: null,
    createdAt,
    updatedAt: createdAt,
  });
  return id;
}

function previousOpenDate(
  db: DemoDatabase,
  today: string,
  timeZone: string,
): string {
  for (let offset = 1; offset <= 14; offset += 1) {
    const date = addLocalDays(today, -offset);
    if (!closed(db, date, timeZone)) return date;
  }
  return addLocalDays(today, -1);
}

function nextOpenDate(
  db: DemoDatabase,
  start: string,
  timeZone: string,
): string {
  for (let offset = 0; offset <= 21; offset += 1) {
    const date = addLocalDays(start, offset);
    if (!closed(db, date, timeZone)) return date;
  }
  return start;
}

function closed(db: DemoDatabase, date: string, timeZone: string): boolean {
  if (
    db.workshopClosures.some(
      (closure) => date >= closure.startsOn && date <= closure.endsOn,
    )
  ) {
    return true;
  }
  const weekday = isoWeekday(date, timeZone);
  const hours = db.workshopHours.find((row) => row.isoWeekday === weekday);
  return !hours || hours.isClosed;
}

function addVisit(
  db: DemoDatabase,
  input: {
    now: Date;
    createdAt: string;
    reference: string;
    workshopId: string;
    customerId: string;
    vehicleId: string;
    service: {
      serviceId: string;
      workshopServiceId: string;
      name: string;
      category: string;
      minutes: number;
      pence: number;
    };
    date: string;
    time: string;
    status: Booking['status'];
    source: Booking['source'];
    adminId: string | null;
    payment:
      'online-paid' | 'online-pending' | 'offline-paid' | 'offline-pending';
    offlineMethod: string | null;
  },
): void {
  const customer = db.customers.find((row) => row.id === input.customerId);
  const vehicle = db.vehicles.find((row) => row.id === input.vehicleId);
  const starts = zonedLocalToUtc(input.date, input.time, TIME_ZONE);
  if (!customer || !vehicle || !starts) return;
  const ends = new Date(starts.getTime() + input.service.minutes * 60_000);
  const split = splitGrossVat(input.service.pence, DEMO_VAT_BPS);
  const bookingId = createId();
  const stamp = input.createdAt;
  db.bookings.push({
    id: bookingId,
    publicReference: input.reference,
    workshopId: input.workshopId,
    customerId: input.customerId,
    vehicleId: input.vehicleId,
    createdByUserId: input.source === 'admin' ? input.adminId : null,
    status: input.status,
    source: input.source,
    customerGivenName: customer.givenName,
    customerFamilyName: customer.familyName,
    customerEmail: customer.email,
    customerPhone: customer.phone,
    vehicleRegistrationNumber: vehicle.registrationNumber,
    vehicleMake: vehicle.make,
    vehicleModel: vehicle.model,
    vehicleColour: vehicle.colour,
    vehicleYear: vehicle.year,
    currency: 'GBP',
    totalGrossPence: split.grossPence,
    totalNetPence: split.netPence,
    totalVatPence: split.vatPence,
    startsAt: starts.toISOString(),
    endsAt: ends.toISOString(),
    notes: null,
    confirmedAt:
      input.status === 'confirmed' || input.status === 'completed'
        ? stamp
        : null,
    completedAt: input.status === 'completed' ? stamp : null,
    cancelledAt: null,
    expiredAt: null,
    createdAt: stamp,
    updatedAt: stamp,
  });
  db.bookingItems.push({
    id: createId(),
    bookingId,
    serviceId: input.service.serviceId,
    workshopServiceId: input.service.workshopServiceId,
    serviceName: input.service.name,
    categoryName: input.service.category,
    durationMinutes: input.service.minutes,
    currency: 'GBP',
    grossPence: split.grossPence,
    netPence: split.netPence,
    vatPence: split.vatPence,
    vatRateBps: DEMO_VAT_BPS,
    createdAt: stamp,
  });
  db.bookingStatusHistory.push({
    id: createId(),
    bookingId,
    fromStatus: null,
    toStatus: input.status === 'completed' ? 'confirmed' : input.status,
    actorType: input.source === 'admin' ? 'administrator' : 'customer',
    actorUserId: input.adminId,
    reason: null,
    createdAt: stamp,
  });
  if (input.status === 'completed') {
    db.bookingStatusHistory.push({
      id: createId(),
      bookingId,
      fromStatus: 'confirmed',
      toStatus: 'completed',
      actorType: 'administrator',
      actorUserId: input.adminId,
      reason: 'Work finished',
      createdAt: stamp,
    });
  }
  const held = input.status === 'pending_payment';
  db.reservations.push({
    id: createId(),
    workshopId: input.workshopId,
    bookingId,
    startsAt: starts.toISOString(),
    endsAt: ends.toISOString(),
    status: held ? 'held' : 'confirmed',
    expiresAt: held
      ? new Date(input.now.getTime() + 8 * 60 * 60_000).toISOString()
      : null,
    capacityUnits: 1,
    createdAt: stamp,
    updatedAt: stamp,
  });
  const payment = paymentFor(
    input.payment,
    input.offlineMethod,
    bookingId,
    split.grossPence,
    input.adminId,
    stamp,
  );
  db.payments.push(payment);
  if (input.payment === 'online-paid') {
    db.paymentEvents.push({
      id: createId(),
      paymentId: payment.id,
      provider: 'demo',
      providerEventId: `seed-${input.reference}`,
      eventType: 'payment_succeeded',
      occurredAt: stamp,
      receivedAt: stamp,
      payload: { amountPence: split.grossPence, currency: 'GBP' },
      processingStatus: 'processed',
      processedAt: stamp,
      processingNote: null,
    });
  }
}

function paymentFor(
  kind: 'online-paid' | 'online-pending' | 'offline-paid' | 'offline-pending',
  offlineMethod: string | null,
  bookingId: string,
  amountPence: number,
  adminId: string | null,
  stamp: string,
): Payment {
  const online = kind.startsWith('online');
  const succeeded = kind.endsWith('paid');
  return {
    id: createId(),
    bookingId,
    method: online ? 'online' : 'offline',
    offlineMethod: online ? null : offlineMethod,
    status: succeeded ? 'succeeded' : 'pending',
    amountPence,
    currency: 'GBP',
    provider: online ? 'demo' : null,
    providerReference: online ? `demo_${bookingId.slice(0, 8)}` : null,
    recordedByUserId: online ? null : adminId,
    succeededAt: succeeded ? stamp : null,
    failedAt: null,
    cancelledAt: null,
    createdAt: stamp,
    updatedAt: stamp,
  };
}
