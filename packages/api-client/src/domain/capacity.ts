import type { AppointmentReservation, WorkshopHour } from '@brs/shared-types';
import {
  addLocalDays,
  formatClock,
  isoWeekday,
  localDate,
  parseClock,
  zonedLocalToUtc,
} from './time.ts';

export type SlotReservation = Pick<
  AppointmentReservation,
  'id' | 'startsAt' | 'endsAt' | 'status' | 'expiresAt' | 'capacityUnits'
>;

export type TimeSlot = {
  startsAt: string;
  endsAt: string;
  remainingCapacity: number;
};

export function reservationCounts(
  reservation: SlotReservation,
  now: Date,
): boolean {
  if (reservation.status === 'confirmed') return true;
  if (reservation.status !== 'held' || !reservation.expiresAt) return false;
  return new Date(reservation.expiresAt).getTime() > now.getTime();
}

export function occupiedUnits(
  reservations: readonly SlotReservation[],
  startsAt: string,
  endsAt: string,
  now: Date,
  ignoreId?: string,
): number {
  const start = new Date(startsAt).getTime();
  const end = new Date(endsAt).getTime();
  let used = 0;
  for (const reservation of reservations) {
    if (ignoreId && reservation.id === ignoreId) continue;
    if (!reservationCounts(reservation, now)) continue;
    const otherStart = new Date(reservation.startsAt).getTime();
    const otherEnd = new Date(reservation.endsAt).getTime();
    if (start < otherEnd && end > otherStart) used += reservation.capacityUnits;
  }
  return used;
}

export function dateIsClosed(
  date: string,
  hours: readonly WorkshopHour[],
  closures: readonly { startsOn: string; endsOn: string }[],
  timeZone: string,
): boolean {
  if (
    closures.some(
      (closure) => date >= closure.startsOn && date <= closure.endsOn,
    )
  ) {
    return true;
  }
  const weekday = isoWeekday(date, timeZone);
  const row = hours.find((hour) => hour.isoWeekday === weekday);
  return !row || row.isClosed || !row.opensAt || !row.closesAt;
}

export function buildSlots(input: {
  date: string;
  timeZone: string;
  opensAt: string;
  closesAt: string;
  intervalMinutes: number;
  durationMinutes: number;
  capacity: number;
  reservations: readonly SlotReservation[];
  now: Date;
}): TimeSlot[] {
  const open = parseClock(input.opensAt);
  const close = parseClock(input.closesAt);
  const slots: TimeSlot[] = [];
  for (
    let cursor = open;
    cursor + input.durationMinutes <= close;
    cursor += input.intervalMinutes
  ) {
    const starts = zonedLocalToUtc(
      input.date,
      formatClock(cursor),
      input.timeZone,
    );
    const endMinutes = cursor + input.durationMinutes;
    const ends = zonedLocalToUtc(
      input.date,
      formatClock(endMinutes),
      input.timeZone,
    );
    if (!starts || !ends) continue;
    if (localDate(ends.toISOString(), input.timeZone) !== input.date) continue;
    if (starts.getTime() <= input.now.getTime()) continue;
    const startsAt = starts.toISOString();
    const endsAt = ends.toISOString();
    const used = occupiedUnits(input.reservations, startsAt, endsAt, input.now);
    const remainingCapacity = input.capacity - used;
    if (remainingCapacity >= 1) {
      slots.push({ startsAt, endsAt, remainingCapacity });
    }
  }
  return slots;
}

export function listCandidateDates(
  timeZone: string,
  now: Date,
  days: number,
): string[] {
  const today = localDate(now.toISOString(), timeZone);
  const dates: string[] = [];
  for (let offset = 0; offset < days; offset += 1) {
    dates.push(addLocalDays(today, offset));
  }
  return dates;
}
