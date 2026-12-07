export const CURRENCY = 'GBP' as const;
export type Currency = typeof CURRENCY;

export type UserRole = 'administrator' | 'customer';
export type UserStatus = 'active' | 'disabled';
export type BookingStatus =
  'pending_payment' | 'confirmed' | 'expired' | 'cancelled' | 'completed';
export type BookingSource = 'online' | 'admin';
export type ReservationStatus = 'held' | 'confirmed' | 'released' | 'expired';
export type PaymentMethod = 'online' | 'offline';
export type PaymentStatus = 'pending' | 'succeeded' | 'failed' | 'cancelled';
export type ActorType =
  'system' | 'customer' | 'administrator' | 'payment_provider';
export type AuditActorType = 'administrator' | 'system';
export type ExceptionReason =
  | 'slot_unavailable_after_payment'
  | 'unmatched_provider_event'
  | 'duplicate_succeeded_payment'
  | 'amount_mismatch'
  | 'provider_event_conflict'
  | 'paid_booking_cancelled';
export type ExceptionStatus = 'open' | 'resolved';
export type ProviderEventType = 'payment_succeeded' | 'payment_failed';
export type ProcessingStatus = 'pending' | 'processed' | 'ignored' | 'failed';

export type User = {
  id: string;
  role: UserRole;
  status: UserStatus;
  email: string | null;
  passwordHash: string | null;
  givenName: string | null;
  familyName: string | null;
  anonymisedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Session = {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
};

export type Customer = {
  id: string;
  userId: string | null;
  givenName: string | null;
  familyName: string | null;
  email: string | null;
  phone: string | null;
  anonymisedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Vehicle = {
  id: string;
  customerId: string;
  registrationNumber: string | null;
  make: string | null;
  model: string | null;
  colour: string | null;
  year: number | null;
  anonymisedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Workshop = {
  id: string;
  name: string;
  slug: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  postcode: string;
  countryCode: 'GB';
  timezone: string;
  phone: string | null;
  email: string | null;
  concurrentVehicleCapacity: number;
  appointmentIntervalMinutes: number;
  reservationHoldMinutes: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ServiceCategory = {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Service = {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type WorkshopService = {
  id: string;
  workshopId: string;
  serviceId: string;
  durationMinutes: number;
  grossPricePence: number;
  vatRateBps: number;
  isEnabled: boolean;
  createdAt: string;
  updatedAt: string;
};

export type WorkshopHour = {
  id: string;
  workshopId: string;
  isoWeekday: number;
  isClosed: boolean;
  opensAt: string | null;
  closesAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type WorkshopClosure = {
  id: string;
  workshopId: string;
  startsOn: string;
  endsOn: string;
  reason: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Booking = {
  id: string;
  publicReference: string;
  workshopId: string;
  customerId: string;
  vehicleId: string;
  createdByUserId: string | null;
  status: BookingStatus;
  source: BookingSource;
  customerGivenName: string | null;
  customerFamilyName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  vehicleRegistrationNumber: string | null;
  vehicleMake: string | null;
  vehicleModel: string | null;
  vehicleColour: string | null;
  vehicleYear: number | null;
  currency: Currency;
  totalGrossPence: number;
  totalNetPence: number;
  totalVatPence: number;
  startsAt: string;
  endsAt: string;
  notes: string | null;
  confirmedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  expiredAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type BookingItem = {
  id: string;
  bookingId: string;
  serviceId: string;
  workshopServiceId: string;
  serviceName: string;
  categoryName: string;
  durationMinutes: number;
  currency: Currency;
  grossPence: number;
  netPence: number;
  vatPence: number;
  vatRateBps: number;
  createdAt: string;
};

export type BookingStatusHistory = {
  id: string;
  bookingId: string;
  fromStatus: BookingStatus | null;
  toStatus: BookingStatus;
  actorType: ActorType;
  actorUserId: string | null;
  reason: string | null;
  createdAt: string;
};

export type AppointmentReservation = {
  id: string;
  workshopId: string;
  bookingId: string;
  startsAt: string;
  endsAt: string;
  status: ReservationStatus;
  expiresAt: string | null;
  capacityUnits: 1;
  createdAt: string;
  updatedAt: string;
};

export type Payment = {
  id: string;
  bookingId: string;
  method: PaymentMethod;
  offlineMethod: string | null;
  status: PaymentStatus;
  amountPence: number;
  currency: Currency;
  provider: string | null;
  providerReference: string | null;
  recordedByUserId: string | null;
  succeededAt: string | null;
  failedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PaymentEvent = {
  id: string;
  paymentId: string | null;
  provider: string;
  providerEventId: string;
  eventType: ProviderEventType;
  occurredAt: string;
  receivedAt: string;
  payload: Record<string, string | number | boolean | null>;
  processingStatus: ProcessingStatus;
  processedAt: string | null;
  processingNote: string | null;
};

export type PaymentException = {
  id: string;
  bookingId: string | null;
  paymentId: string | null;
  paymentEventId: string | null;
  reason: ExceptionReason;
  status: ExceptionStatus;
  resolutionNote: string | null;
  resolvedByUserId: string | null;
  createdAt: string;
  resolvedAt: string | null;
};

export type AuditLog = {
  id: string;
  occurredAt: string;
  actorUserId: string | null;
  actorType: AuditActorType;
  action: string;
  entityType: string;
  entityId: string;
  workshopId: string | null;
  metadata: Record<string, unknown>;
};

export const WEEKDAYS = [
  { iso: 1, label: 'Monday' },
  { iso: 2, label: 'Tuesday' },
  { iso: 3, label: 'Wednesday' },
  { iso: 4, label: 'Thursday' },
  { iso: 5, label: 'Friday' },
  { iso: 6, label: 'Saturday' },
  { iso: 7, label: 'Sunday' },
] as const;

export const DEMO_OFFLINE_METHODS = [
  'Cash',
  'Bank transfer',
  'Card terminal',
] as const;
