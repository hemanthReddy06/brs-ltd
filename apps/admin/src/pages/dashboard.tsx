import type { BookingView } from '@brs/api-client';
import {
  BOOKING_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  bookingStatusTone,
  formatDuration,
  formatPence,
  paymentStatusTone,
} from '@brs/shared-types';
import { QueryGate, StatusBadge, useSubscribedQuery } from '@brs/ui';
import { useCallback } from 'react';
import { Link } from 'react-router';
import { useClient } from '../session.tsx';

export function DashboardPage() {
  const client = useClient();
  const load = useCallback(() => client.dashboard.summary(), [client]);
  const profileQuery = useCallback(
    () => client.workshops.getPrimary(),
    [client],
  );
  const summary = useSubscribedQuery(client.subscribe, load);
  const profile = useSubscribedQuery(client.subscribe, profileQuery);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Today</h1>
          <QueryGate state={summary}>
            {(data) => (
              <p className="text-sm text-ink-soft">{data.todayLabel}</p>
            )}
          </QueryGate>
        </div>
        <Link
          to="/bookings/new"
          className="inline-flex min-h-11 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white"
        >
          New booking
        </Link>
      </div>
      <QueryGate state={summary}>
        {(data) => (
          <>
            <div className="grid grid-cols-3 gap-2 rounded-lg border border-line bg-card p-3 text-sm">
              <p>
                <span className="block text-ink-soft">Today</span>
                <span className="text-lg font-semibold">
                  {data.todayAppointmentCount}
                </span>
              </p>
              <p>
                <span className="block text-ink-soft">Unpaid</span>
                <span className="text-lg font-semibold">
                  {data.awaitingPaymentCount}
                </span>
              </p>
              <p>
                <span className="block text-ink-soft">This week</span>
                <span className="text-lg font-semibold">
                  {formatPence(data.weekRevenuePence)}
                </span>
              </p>
            </div>
            {profile.data ? (
              <p className="text-sm text-ink-soft">
                Capacity is {profile.data.concurrentVehicleCapacity} vehicles at
                once.
              </p>
            ) : null}
            <section className="flex flex-col gap-4">
              {data.today.length === 0 ? (
                <p className="text-sm text-ink-soft">
                  Nothing is booked for today.
                </p>
              ) : (
                groupToday(data.today).map((group) => (
                  <div key={group.key} className="flex flex-col gap-2">
                    <h2 className="text-sm font-semibold">
                      {group.label}
                      {profile.data ? (
                        <span className="ml-2 font-normal text-ink-soft">
                          {group.bookings.length} of{' '}
                          {profile.data.concurrentVehicleCapacity}
                        </span>
                      ) : null}
                    </h2>
                    {group.bookings.map((booking) => {
                      const payment = booking.payments.at(-1);
                      return (
                        <Link
                          key={booking.id}
                          to={`/bookings/${booking.id}`}
                          className="rounded-lg border border-line bg-card px-3 py-3 text-sm shadow-[var(--shadow-card)]"
                        >
                          <span className="flex items-start justify-between gap-3">
                            <span>
                              <span className="block font-medium">
                                {booking.customerName} ·{' '}
                                {booking.registrationNumber}
                              </span>
                              <span className="block text-ink-soft">
                                {booking.items
                                  .map((item) => item.serviceName)
                                  .join(', ')}
                                {' · '}
                                {formatDuration(booking.durationMinutes)}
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
                    })}
                  </div>
                ))
              )}
            </section>
          </>
        )}
      </QueryGate>
    </div>
  );
}

function groupToday(bookings: BookingView[]) {
  const groups = new Map<string, typeof bookings>();
  for (const booking of bookings) {
    const current = groups.get(booking.startsAt) ?? [];
    current.push(booking);
    groups.set(booking.startsAt, current);
  }
  return [...groups.entries()].map(([key, rows]) => ({
    key,
    label: rows[0]?.scheduleLabel ?? key,
    bookings: rows,
  }));
}
