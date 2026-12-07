import {
  formatDisplayDate,
  formatTime,
  type BookingView,
} from '@brs/api-client';
import { Card, QueryGate, useSubscribedQuery } from '@brs/ui';
import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useClient } from '../session.tsx';

export function CalendarPage() {
  const client = useClient();
  const bookingsQuery = useCallback(() => client.bookings.list(), [client]);
  const profileQuery = useCallback(
    () => client.workshops.getPrimary(),
    [client],
  );
  const bookings = useSubscribedQuery(client.subscribe, bookingsQuery);
  const profile = useSubscribedQuery(client.subscribe, profileQuery);
  const [anchor, setAnchor] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );

  const days = useMemo(() => {
    const timezone = profile.data?.timezone ?? 'Europe/London';
    const start = startOfWeek(anchor);
    return Array.from({ length: 7 }, (_, index) => addDays(start, index)).map(
      (date) => ({
        date,
        label: formatDisplayDate(date, timezone),
        bookings: (bookings.data ?? []).filter(
          (booking) =>
            localDate(booking.startsAt, timezone) === date &&
            booking.status !== 'cancelled' &&
            booking.status !== 'expired',
        ),
      }),
    );
  }, [anchor, bookings.data, profile.data?.timezone]);

  const timezone = profile.data?.timezone ?? 'Europe/London';
  const selected = days.find((day) => day.date === anchor) ?? days[0];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Calendar</h1>
        <div className="flex gap-2">
          <button
            type="button"
            className="min-h-11 rounded-lg border border-line px-3 text-sm"
            onClick={() => setAnchor(addDays(anchor, -7))}
          >
            Previous
          </button>
          <button
            type="button"
            className="min-h-11 rounded-lg border border-line px-3 text-sm"
            onClick={() => setAnchor(addDays(anchor, 7))}
          >
            Next
          </button>
        </div>
      </div>
      <QueryGate state={bookings}>
        {() => (
          <>
            <div className="flex gap-2 overflow-x-auto lg:hidden">
              {days.map((day) => (
                <button
                  key={day.date}
                  type="button"
                  className={`min-h-16 min-w-20 shrink-0 rounded-lg border px-2 text-xs ${anchor === day.date ? 'border-brand bg-brand text-white' : 'border-line bg-card'}`}
                  onClick={() => setAnchor(day.date)}
                >
                  {day.label}
                  <span className="mt-1 block">{day.bookings.length}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-3 lg:hidden">
              {selected && selected.bookings.length === 0 ? (
                <p className="text-sm text-ink-soft">No visits on this day.</p>
              ) : null}
              {selected?.bookings.map((booking) => (
                <VisitCard
                  key={booking.id}
                  booking={booking}
                  timezone={timezone}
                />
              ))}
            </div>
            <div className="hidden gap-2 lg:grid lg:grid-cols-7">
              {days.map((day) => (
                <div
                  key={day.date}
                  className="min-h-80 rounded-xl border border-line bg-card p-2"
                >
                  <p className="mb-2 text-xs font-medium text-ink-soft">
                    {day.label}
                  </p>
                  <div className="flex flex-col gap-2">
                    {day.bookings.map((booking) => (
                      <Link
                        key={booking.id}
                        to={`/bookings/${booking.id}`}
                        className="rounded-lg bg-brand-soft px-2 py-2 text-xs text-brand"
                      >
                        <span className="block font-medium">
                          {formatTime(booking.startsAt, timezone)}
                        </span>
                        <span className="block">
                          {booking.registrationNumber}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </QueryGate>
    </div>
  );
}

function VisitCard({
  booking,
  timezone,
}: {
  booking: BookingView;
  timezone: string;
}) {
  return (
    <Link to={`/bookings/${booking.id}`}>
      <Card className="p-4">
        <p className="font-medium">{formatTime(booking.startsAt, timezone)}</p>
        <p className="text-sm text-ink-soft">
          {booking.customerName} · {booking.registrationNumber}
        </p>
      </Card>
    </Link>
  );
}

function localDate(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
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
