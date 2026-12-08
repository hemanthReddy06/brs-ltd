import {
  formatDisplayDate,
  formatTime,
  type BookingView,
  type WorkshopProfile,
} from '@brs/api-client';

type WorkshopHourView = WorkshopProfile['hours'][number];
import {
  BOOKING_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  bookingStatusTone,
  formatDuration,
  paymentStatusTone,
} from '@brs/shared-types';
import { QueryGate, StatusBadge, useSubscribedQuery } from '@brs/ui';
import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useClient } from '../session.tsx';

const HOUR_HEIGHT = 64;

export function CalendarPage() {
  const client = useClient();
  const bookingsQuery = useCallback(() => client.bookings.list(), [client]);
  const profileQuery = useCallback(
    () => client.workshops.getPrimary(),
    [client],
  );
  const bookings = useSubscribedQuery(client.subscribe, bookingsQuery);
  const profile = useSubscribedQuery(client.subscribe, profileQuery);
  const [anchor, setAnchor] = useState<string | null>(null);
  const timezone = profile.data?.timezone ?? 'Europe/London';
  const today = todayKey(timezone);
  const active = anchor ?? today;

  const days = useMemo(() => {
    const start = startOfWeek(active);
    return Array.from({ length: 7 }, (_, index) => addDays(start, index)).map(
      (date) => {
        const visits = (bookings.data ?? []).filter(
          (booking) =>
            localDate(booking.startsAt, timezone) === date &&
            booking.status !== 'cancelled' &&
            booking.status !== 'expired',
        );
        return {
          date,
          label: formatDisplayDate(date, timezone),
          visits,
        };
      },
    );
  }, [active, bookings.data, timezone]);

  const selected = days.find((day) => day.date === active) ?? days[0];
  const hours = profile.data?.hours ?? [];
  const span = useMemo(
    () => weekWindow(days, hours, timezone),
    [days, hours, timezone],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Diary</h1>
          <p className="text-sm text-ink-soft">
            {profile.data
              ? `${profile.data.concurrentVehicleCapacity} vehicles at once. Side-by-side blocks share a time. They are not bays or mechanics.`
              : 'Loading the workshop day.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/bookings/new"
            className="inline-flex min-h-11 items-center rounded-lg bg-brand px-3 text-sm font-medium text-white"
          >
            New booking
          </Link>
          <button
            type="button"
            className="min-h-11 rounded-lg border border-line px-3 text-sm"
            onClick={() => setAnchor(addDays(active, -7))}
          >
            Previous
          </button>
          <button
            type="button"
            className="min-h-11 rounded-lg border border-line px-3 text-sm"
            onClick={() => setAnchor(today)}
          >
            This week
          </button>
          <button
            type="button"
            className="min-h-11 rounded-lg border border-line px-3 text-sm"
            onClick={() => setAnchor(addDays(active, 7))}
          >
            Next
          </button>
        </div>
      </div>
      <QueryGate state={bookings}>
        {() => (
          <>
            <div className="relative lg:hidden">
              <div
                className="flex snap-x gap-2 overflow-x-auto pb-1 pr-10"
                role="group"
                aria-label="Days this week"
              >
                {days.map((day) => (
                  <button
                    key={day.date}
                    type="button"
                    aria-pressed={active === day.date}
                    className={`min-h-16 w-[5.5rem] shrink-0 snap-start rounded-lg border px-2 text-xs ${active === day.date ? 'border-brand bg-brand text-white' : 'border-line bg-card'} ${day.date === today && active !== day.date ? 'ring-2 ring-brand' : ''}`}
                    onClick={() => setAnchor(day.date)}
                  >
                    {day.label}
                    <span className="mt-1 block">
                      {day.visits.length}{' '}
                      {day.visits.length === 1 ? 'visit' : 'visits'}
                    </span>
                  </button>
                ))}
              </div>
              <div
                className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-paper to-transparent"
                aria-hidden="true"
              />
            </div>
            <p className="text-xs text-ink-soft lg:hidden">
              Swipe the days. The next day peeks in from the right.
            </p>
            <div className="flex flex-col gap-2 lg:hidden">
              {selected && selected.visits.length === 0 ? (
                <p className="text-sm text-ink-soft">No visits on this day.</p>
              ) : null}
              {selected
                ? groupByTime(selected.visits, timezone).map((group) => (
                    <section key={group.time} className="flex flex-col gap-2">
                      <h2 className="text-sm font-semibold">
                        {group.time}
                        <span className="ml-2 font-normal text-ink-soft">
                          {group.visits.length} of{' '}
                          {profile.data?.concurrentVehicleCapacity ?? '—'}{' '}
                          vehicles
                        </span>
                      </h2>
                      {group.visits.map((booking) => (
                        <AgendaCard
                          key={booking.id}
                          booking={booking}
                          timezone={timezone}
                        />
                      ))}
                    </section>
                  ))
                : null}
            </div>
            <div className="hidden overflow-x-auto lg:block">
              <div className="grid min-w-[52rem] grid-cols-[3.5rem_repeat(7,minmax(0,1fr))] gap-2">
                <div />
                {days.map((day) => (
                  <div key={day.date}>
                    <p
                      className={`rounded-lg px-2 py-2 text-xs font-medium ${day.date === today ? 'bg-brand text-white' : 'text-ink-soft'}`}
                    >
                      {day.label}
                      <span className="mt-1 block font-normal">
                        {day.visits.length}{' '}
                        {day.visits.length === 1 ? 'visit' : 'visits'}
                      </span>
                    </p>
                  </div>
                ))}
                <TimeRail span={span} />
                {days.map((day) => (
                  <DayColumn
                    key={day.date}
                    day={day}
                    hours={hours}
                    timezone={timezone}
                    today={today}
                    span={span}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </QueryGate>
    </div>
  );
}

function AgendaCard({
  booking,
  timezone,
}: {
  booking: BookingView;
  timezone: string;
}) {
  const payment = booking.payments.at(-1);
  return (
    <Link
      to={`/bookings/${booking.id}`}
      className="block rounded-lg border border-line bg-card px-3 py-3 text-sm shadow-[var(--shadow-card)]"
    >
      <span className="flex items-start justify-between gap-2">
        <span>
          <span className="block font-semibold">
            {formatTime(booking.startsAt, timezone)}
            <span className="font-normal text-ink-soft">
              {' '}
              · {formatDuration(booking.durationMinutes)}
            </span>
          </span>
          <span className="mt-1 block">{booking.customerName}</span>
          <span className="block text-ink-soft">
            {booking.registrationNumber}
          </span>
          <span className="mt-1 block">
            {booking.items.map((item) => item.serviceName).join(', ')}
          </span>
        </span>
        <StatusBadge
          tone={bookingStatusTone(booking.status)}
          label={BOOKING_STATUS_LABELS[booking.status]}
        />
      </span>
      {payment ? (
        <span className="mt-2 block">
          <StatusBadge
            tone={paymentStatusTone(payment.status)}
            label={PAYMENT_STATUS_LABELS[payment.status]}
          />
        </span>
      ) : null}
    </Link>
  );
}

function TimeRail({ span }: { span: DayWindow | null }) {
  if (!span || span.closed) return <div />;
  const marks = [];
  for (let minute = span.open; minute < span.close; minute += 60) {
    marks.push(minute);
  }
  return (
    <div className="relative" style={{ height: span.height }}>
      {marks.map((minute) => (
        <span
          key={minute}
          className="absolute right-1 text-[11px] text-ink-soft"
          style={{ top: ((minute - span.open) / 60) * HOUR_HEIGHT }}
        >
          {clock(minute)}
        </span>
      ))}
    </div>
  );
}

function DayColumn({
  day,
  hours,
  timezone,
  today,
  span,
}: {
  day: { date: string; visits: BookingView[] };
  hours: WorkshopHourView[];
  timezone: string;
  today: string;
  span: DayWindow | null;
}) {
  const hour = hourForDate(day.date, hours);
  if (!span || hour?.isClosed) {
    return (
      <div className="rounded-lg border border-dashed border-line bg-paper-deep p-2 text-xs text-ink-soft">
        Closed
      </div>
    );
  }
  const placed = placeVisits(day.visits, timezone);
  const now = minutesInZone(new Date().toISOString(), timezone);
  return (
    <div
      className={`relative rounded-lg border bg-card ${day.date === today ? 'border-brand' : 'border-line'}`}
      style={{ height: span.height }}
    >
      {day.date === today && now >= span.open && now <= span.close ? (
        <div
          className="absolute inset-x-0 z-10 border-t-2 border-copper"
          style={{ top: ((now - span.open) / 60) * HOUR_HEIGHT }}
          aria-hidden="true"
        />
      ) : null}
      {placed.map(({ booking, lane, lanes }) => {
        const start = visitStart(booking, timezone);
        const end = visitEnd(booking, timezone);
        const payment = booking.payments.at(-1);
        return (
          <Link
            key={booking.id}
            to={`/bookings/${booking.id}`}
            className="absolute overflow-hidden rounded-md bg-brand-soft px-1.5 py-1 text-[11px] leading-snug text-brand"
            style={{
              top: ((start - span.open) / 60) * HOUR_HEIGHT + 2,
              height: Math.max(((end - start) / 60) * HOUR_HEIGHT - 4, 36),
              left: `calc(${(lane / lanes) * 100}% + 2px)`,
              width: `calc(${100 / lanes}% - 4px)`,
            }}
          >
            <span className="block font-semibold">
              {formatTime(booking.startsAt, timezone)}{' '}
              {booking.registrationNumber}
            </span>
            <span className="block truncate text-ink">
              {booking.customerName}
            </span>
            <span className="block truncate">
              {booking.items.map((item) => item.serviceName).join(', ')}
            </span>
            <span className="block truncate">
              {BOOKING_STATUS_LABELS[booking.status]}
              {payment ? ` · ${PAYMENT_STATUS_LABELS[payment.status]}` : ''}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

function groupByTime(visits: BookingView[], timezone: string) {
  const groups = new Map<string, BookingView[]>();
  for (const visit of [...visits].sort((a, b) =>
    a.startsAt.localeCompare(b.startsAt),
  )) {
    const key = visit.startsAt;
    groups.set(key, [...(groups.get(key) ?? []), visit]);
  }
  return [...groups.entries()].map(([, rows]) => ({
    time: rows[0] ? formatTime(rows[0].startsAt, timezone) : '',
    visits: rows,
  }));
}

function placeVisits(visits: BookingView[], timezone: string) {
  const sorted = [...visits].sort((a, b) =>
    a.startsAt.localeCompare(b.startsAt),
  );
  const laneEnds: number[] = [];
  const assigned: Array<{ booking: BookingView; lane: number }> = [];
  for (const booking of sorted) {
    const start = visitStart(booking, timezone);
    const end = visitEnd(booking, timezone);
    let lane = laneEnds.findIndex((value) => value <= start);
    if (lane < 0) {
      lane = laneEnds.length;
      laneEnds.push(end);
    } else {
      laneEnds[lane] = end;
    }
    assigned.push({ booking, lane });
  }
  const lanes = Math.max(1, laneEnds.length);
  return assigned.map((item) => ({ ...item, lanes }));
}

function weekWindow(
  days: Array<{ date: string; visits: BookingView[] }>,
  hours: WorkshopHourView[],
  timezone: string,
): DayWindow | null {
  const windows = days
    .map((day) => dayWindow(day.date, day.visits, hours, timezone))
    .filter((item): item is DayWindow => item !== null && !item.closed);
  if (windows.length === 0) return null;
  const open = Math.min(...windows.map((item) => item.open));
  const close = Math.max(...windows.map((item) => item.close));
  return {
    open,
    close,
    height: ((close - open) / 60) * HOUR_HEIGHT,
    closed: false,
  };
}

type DayWindow = {
  open: number;
  close: number;
  height: number;
  closed: boolean;
};

function dayWindow(
  date: string,
  visits: BookingView[],
  hours: WorkshopHourView[],
  timezone: string,
): DayWindow | null {
  const hour = hourForDate(date, hours);
  if (!hour) return null;
  if (hour.isClosed || !hour.opensAt || !hour.closesAt) {
    return { open: 9 * 60, close: 10 * 60, height: HOUR_HEIGHT, closed: true };
  }
  let open = parseClock(hour.opensAt);
  let close = parseClock(hour.closesAt);
  for (const visit of visits) {
    open = Math.min(open, visitStart(visit, timezone));
    close = Math.max(close, visitEnd(visit, timezone));
  }
  if (close <= open) close = open + 60;
  return {
    open,
    close,
    height: ((close - open) / 60) * HOUR_HEIGHT,
    closed: false,
  };
}

function hourForDate(date: string, hours: WorkshopHourView[]) {
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
  const iso = weekday === 0 ? 7 : weekday;
  return hours.find((hour) => hour.isoWeekday === iso);
}

function visitStart(booking: BookingView, timezone: string) {
  return minutesInZone(booking.startsAt, timezone);
}

function visitEnd(booking: BookingView, timezone: string) {
  const start = visitStart(booking, timezone);
  const end = minutesInZone(booking.endsAt, timezone);
  return end > start ? end : start + booking.durationMinutes;
}

function minutesInZone(iso: string, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso));
  const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? 0);
  const minute = Number(
    parts.find((part) => part.type === 'minute')?.value ?? 0,
  );
  return hour * 60 + minute;
}

function parseClock(value: string): number {
  const [hour, minute] = value.slice(0, 5).split(':').map(Number);
  return (hour ?? 0) * 60 + (minute ?? 0);
}

function clock(minutes: number): string {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function localDate(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}

function todayKey(timeZone: string): string {
  return localDate(new Date().toISOString(), timeZone);
}

function startOfWeek(date: string): string {
  const value = new Date(`${date}T12:00:00Z`);
  const day = value.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  value.setUTCDate(value.getUTCDate() + diff);
  return value.toISOString().slice(0, 10);
}

function addDays(date: string, days: number): string {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}
