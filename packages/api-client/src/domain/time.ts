const WEEKDAY_INDEX: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

function part(
  instant: Date,
  timeZone: string,
  type: Intl.DateTimeFormatPartTypes,
): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    weekday: 'short',
  }).formatToParts(instant);
  const found = parts.find((item) => item.type === type);
  return found?.value ?? '';
}

function zoneOffsetMs(instant: Date, timeZone: string): number {
  const year = Number(part(instant, timeZone, 'year'));
  const month = Number(part(instant, timeZone, 'month'));
  const day = Number(part(instant, timeZone, 'day'));
  const hour = Number(part(instant, timeZone, 'hour'));
  const minute = Number(part(instant, timeZone, 'minute'));
  const second = Number(part(instant, timeZone, 'second'));
  return (
    Date.UTC(year, month - 1, day, hour, minute, second) - instant.getTime()
  );
}

/** Convert a workshop-local date and time to UTC. Returns null when the local time does not exist. */
export function zonedLocalToUtc(
  date: string,
  time: string,
  timeZone: string,
): Date | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(time);
  if (!dateMatch || !timeMatch) return null;
  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  const guess = Date.UTC(year, month - 1, day, hour, minute, 0);
  let instant = guess - zoneOffsetMs(new Date(guess), timeZone);
  instant = guess - zoneOffsetMs(new Date(instant), timeZone);
  const resolved = new Date(instant);
  if (localDate(resolved.toISOString(), timeZone) !== date) return null;
  if (formatTime(resolved.toISOString(), timeZone) !== time) return null;
  return resolved;
}

export function localDate(iso: string, timeZone: string): string {
  const instant = new Date(iso);
  const year = part(instant, timeZone, 'year');
  const month = part(instant, timeZone, 'month');
  const day = part(instant, timeZone, 'day');
  return `${year}-${month}-${day}`;
}

export function formatTime(iso: string, timeZone: string): string {
  const instant = new Date(iso);
  return `${part(instant, timeZone, 'hour')}:${part(instant, timeZone, 'minute')}`;
}

export function todayInZone(timeZone: string, now: Date): string {
  return localDate(now.toISOString(), timeZone);
}

export function addLocalDays(date: string, days: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) throw new Error('Invalid date.');
  const utc = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days),
  );
  return utc.toISOString().slice(0, 10);
}

export function isoWeekday(date: string, timeZone: string): number {
  const noon = zonedLocalToUtc(date, '12:00', timeZone);
  if (!noon) throw new Error('Invalid workshop date.');
  const label = part(noon, timeZone, 'weekday');
  const weekday = WEEKDAY_INDEX[label];
  if (!weekday) throw new Error('Invalid weekday.');
  return weekday;
}

export function parseClock(value: string): number {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) throw new Error('Invalid time.');
  return Number(match[1]) * 60 + Number(match[2]);
}

export function formatClock(minutes: number): string {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function formatDisplayDate(date: string, timeZone: string): string {
  const noon = zonedLocalToUtc(date, '12:00', timeZone);
  if (!noon) return date;
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(noon);
}

export function formatDisplayInstant(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(iso));
}

export function startOfLocalDay(date: string, timeZone: string): Date | null {
  return zonedLocalToUtc(date, '00:00', timeZone);
}
