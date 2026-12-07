import type { BookingStatus } from '@brs/shared-types';

const ADMIN_TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  pending_payment: ['cancelled'],
  confirmed: ['completed', 'cancelled'],
  expired: [],
  cancelled: [],
  completed: [],
};

export function canAdministratorTransition(
  from: BookingStatus,
  to: BookingStatus,
): boolean {
  return ADMIN_TRANSITIONS[from].includes(to);
}
