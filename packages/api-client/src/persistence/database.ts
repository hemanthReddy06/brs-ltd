import type {
  AppointmentReservation,
  AuditLog,
  Booking,
  BookingItem,
  BookingStatusHistory,
  Customer,
  Payment,
  PaymentEvent,
  PaymentException,
  Service,
  ServiceCategory,
  Session,
  User,
  Vehicle,
  Workshop,
  WorkshopClosure,
  WorkshopHour,
  WorkshopService,
} from '@brs/shared-types';

export type DemoDatabase = {
  version: 1;
  users: User[];
  sessions: Session[];
  customers: Customer[];
  vehicles: Vehicle[];
  workshops: Workshop[];
  serviceCategories: ServiceCategory[];
  services: Service[];
  workshopServices: WorkshopService[];
  workshopHours: WorkshopHour[];
  workshopClosures: WorkshopClosure[];
  bookings: Booking[];
  bookingItems: BookingItem[];
  bookingStatusHistory: BookingStatusHistory[];
  reservations: AppointmentReservation[];
  payments: Payment[];
  paymentEvents: PaymentEvent[];
  paymentExceptions: PaymentException[];
  auditLogs: AuditLog[];
};

export const DATABASE_KEY = 'brs.connect.demo.v1';

export function emptyDatabase(): DemoDatabase {
  return {
    version: 1,
    users: [],
    sessions: [],
    customers: [],
    vehicles: [],
    workshops: [],
    serviceCategories: [],
    services: [],
    workshopServices: [],
    workshopHours: [],
    workshopClosures: [],
    bookings: [],
    bookingItems: [],
    bookingStatusHistory: [],
    reservations: [],
    payments: [],
    paymentEvents: [],
    paymentExceptions: [],
    auditLogs: [],
  };
}
