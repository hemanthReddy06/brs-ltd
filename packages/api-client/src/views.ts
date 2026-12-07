import type { Booking, BookingStatus, PaymentStatus } from '@brs/shared-types';
import { formatDisplayInstant } from './domain/time.ts';
import type { DemoDatabase } from './persistence/database.ts';

export type QuoteLine = {
  workshopServiceId: string;
  serviceId: string;
  serviceName: string;
  categoryName: string;
  durationMinutes: number;
  grossPence: number;
  netPence: number;
  vatPence: number;
  vatRateBps: number;
};

export type Quote = {
  lines: QuoteLine[];
  totalGrossPence: number;
  totalNetPence: number;
  totalVatPence: number;
  durationMinutes: number;
  currency: 'GBP';
};

export type PaymentView = {
  id: string;
  method: 'online' | 'offline';
  offlineMethod: string | null;
  status: PaymentStatus;
  amountPence: number;
  provider: string | null;
};

export type HistoryView = {
  id: string;
  fromStatus: BookingStatus | null;
  toStatus: BookingStatus;
  actorType: string;
  reason: string | null;
  createdAt: string;
};

export type ExceptionView = {
  id: string;
  reason: string;
  status: 'open' | 'resolved';
  resolutionNote: string | null;
};

export type BookingView = {
  id: string;
  publicReference: string;
  status: BookingStatus;
  source: 'online' | 'admin';
  startsAt: string;
  endsAt: string;
  scheduleLabel: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  registrationNumber: string;
  vehicleLabel: string;
  items: QuoteLine[];
  totalGrossPence: number;
  totalNetPence: number;
  totalVatPence: number;
  durationMinutes: number;
  currency: 'GBP';
  notes: string | null;
  payments: PaymentView[];
  history: HistoryView[];
  exceptions: ExceptionView[];
};

export type SessionUser = {
  id: string;
  role: 'administrator' | 'customer';
  email: string;
  givenName: string;
  familyName: string;
  customerId: string | null;
};

export type CatalogueService = {
  serviceId: string;
  workshopServiceId: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  categoryActive: boolean;
  name: string;
  slug: string;
  description: string | null;
  durationMinutes: number;
  grossPricePence: number;
  netPence: number;
  vatPence: number;
  vatRateBps: number;
  isEnabled: boolean;
};

export type CatalogueCategory = {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  services: CatalogueService[];
};

export type DateAvailability = {
  date: string;
  state: 'open' | 'closed' | 'full';
};

export type CustomerSummary = {
  id: string;
  givenName: string;
  familyName: string;
  email: string;
  phone: string;
  registrations: string[];
  bookingCount: number;
};

export type VehicleView = {
  id: string;
  registrationNumber: string;
  make: string | null;
  model: string | null;
  colour: string | null;
  year: number | null;
  label: string;
};

export type WorkshopHourView = {
  isoWeekday: number;
  label: string;
  isClosed: boolean;
  opensAt: string | null;
  closesAt: string | null;
};

export type ClosureView = {
  id: string;
  startsOn: string;
  endsOn: string;
  reason: string | null;
};

export type WorkshopProfile = {
  id: string;
  name: string;
  slug: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  postcode: string;
  phone: string | null;
  email: string | null;
  timezone: string;
  concurrentVehicleCapacity: number;
  appointmentIntervalMinutes: number;
  reservationHoldMinutes: number;
  todayLabel: string;
  hours: WorkshopHourView[];
  closures: ClosureView[];
};

export type AuditView = {
  id: string;
  occurredAt: string;
  action: string;
  summary: string;
};

export type DashboardSummary = {
  todayLabel: string;
  todayAppointmentCount: number;
  awaitingPaymentCount: number;
  weekRevenuePence: number;
  today: BookingView[];
};

export function vehicleLabel(input: {
  make: string | null;
  model: string | null;
  colour: string | null;
  year: number | null;
}): string {
  const parts = [
    input.make,
    input.model,
    input.colour,
    input.year?.toString() ?? null,
  ].filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join(' ') : 'Vehicle details not recorded';
}

export function toBookingView(
  db: DemoDatabase,
  booking: Booking,
  timeZone: string,
): BookingView {
  const items = db.bookingItems.filter((item) => item.bookingId === booking.id);
  const customerName = [booking.customerGivenName, booking.customerFamilyName]
    .filter(Boolean)
    .join(' ');
  return {
    id: booking.id,
    publicReference: booking.publicReference,
    status: booking.status,
    source: booking.source,
    startsAt: booking.startsAt,
    endsAt: booking.endsAt,
    scheduleLabel: formatDisplayInstant(booking.startsAt, timeZone),
    customerName,
    customerEmail: booking.customerEmail ?? '',
    customerPhone: booking.customerPhone ?? '',
    registrationNumber: booking.vehicleRegistrationNumber ?? '',
    vehicleLabel: vehicleLabel({
      make: booking.vehicleMake,
      model: booking.vehicleModel,
      colour: booking.vehicleColour,
      year: booking.vehicleYear,
    }),
    items: items.map((item) => ({
      workshopServiceId: item.workshopServiceId,
      serviceId: item.serviceId,
      serviceName: item.serviceName,
      categoryName: item.categoryName,
      durationMinutes: item.durationMinutes,
      grossPence: item.grossPence,
      netPence: item.netPence,
      vatPence: item.vatPence,
      vatRateBps: item.vatRateBps,
    })),
    totalGrossPence: booking.totalGrossPence,
    totalNetPence: booking.totalNetPence,
    totalVatPence: booking.totalVatPence,
    durationMinutes: items.reduce((sum, item) => sum + item.durationMinutes, 0),
    currency: 'GBP',
    notes: booking.notes,
    payments: db.payments
      .filter((payment) => payment.bookingId === booking.id)
      .map((payment) => ({
        id: payment.id,
        method: payment.method,
        offlineMethod: payment.offlineMethod,
        status: payment.status,
        amountPence: payment.amountPence,
        provider: payment.provider,
      })),
    history: db.bookingStatusHistory
      .filter((row) => row.bookingId === booking.id)
      .map((row) => ({
        id: row.id,
        fromStatus: row.fromStatus,
        toStatus: row.toStatus,
        actorType: row.actorType,
        reason: row.reason,
        createdAt: row.createdAt,
      })),
    exceptions: db.paymentExceptions
      .filter((row) => row.bookingId === booking.id)
      .map((row) => ({
        id: row.id,
        reason: row.reason,
        status: row.status,
        resolutionNote: row.resolutionNote,
      })),
  };
}
