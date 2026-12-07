import {
  BOOKING_STATUS_LABELS,
  bookingStatusTone,
  formatPence,
} from '@brs/shared-types';
import { Card, QueryGate, StatusBadge, useSubscribedQuery } from '@brs/ui';
import { useCallback } from 'react';
import { Link } from 'react-router';
import { useClient } from '../session.tsx';

export function DashboardPage() {
  const client = useClient();
  const load = useCallback(() => client.dashboard.summary(), [client]);
  const summary = useSubscribedQuery(client.subscribe, load);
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
            <div className="grid gap-3 sm:grid-cols-3">
              <Card className="p-4">
                <p className="text-sm text-ink-soft">Appointments</p>
                <p className="mt-1 text-2xl font-semibold">
                  {data.todayAppointmentCount}
                </p>
              </Card>
              <Card className="p-4">
                <p className="text-sm text-ink-soft">Awaiting payment</p>
                <p className="mt-1 text-2xl font-semibold">
                  {data.awaitingPaymentCount}
                </p>
              </Card>
              <Card className="p-4">
                <p className="text-sm text-ink-soft">Taken this week</p>
                <p className="mt-1 text-2xl font-semibold">
                  {formatPence(data.weekRevenuePence)}
                </p>
              </Card>
            </div>
            <section className="flex flex-col gap-3">
              {data.today.length === 0 ? (
                <p className="text-sm text-ink-soft">
                  Nothing is booked for today.
                </p>
              ) : (
                data.today.map((booking) => (
                  <Link key={booking.id} to={`/bookings/${booking.id}`}>
                    <Card className="flex items-start justify-between gap-3 p-4">
                      <span>
                        <span className="block font-medium">
                          {booking.scheduleLabel}
                        </span>
                        <span className="block text-sm text-ink-soft">
                          {booking.customerName} · {booking.registrationNumber}
                        </span>
                        <span className="block text-sm">
                          {booking.items
                            .map((item) => item.serviceName)
                            .join(', ')}
                        </span>
                      </span>
                      <StatusBadge
                        tone={bookingStatusTone(booking.status)}
                        label={BOOKING_STATUS_LABELS[booking.status]}
                      />
                    </Card>
                  </Link>
                ))
              )}
            </section>
          </>
        )}
      </QueryGate>
    </div>
  );
}
