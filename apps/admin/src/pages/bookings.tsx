import type { BookingStatus } from '@brs/shared-types';
import {
  BOOKING_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  bookingStatusTone,
  formatDuration,
  formatPence,
  paymentStatusTone,
} from '@brs/shared-types';
import {
  Card,
  QueryGate,
  SearchField,
  SelectField,
  StatusBadge,
  useSubscribedQuery,
} from '@brs/ui';
import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { useClient } from '../session.tsx';

const filters = [
  'all',
  'pending_payment',
  'confirmed',
  'completed',
  'cancelled',
  'expired',
] as const;

export function BookingsPage() {
  const client = useClient();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<(typeof filters)[number]>('all');
  const load = useCallback(
    () => client.bookings.list(query, status),
    [client, query, status],
  );
  const bookings = useSubscribedQuery(client.subscribe, load);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Bookings</h1>
        <Link
          to="/bookings/new"
          className="inline-flex min-h-11 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white"
        >
          New
        </Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
        <SearchField
          label="Search reference, name or registration"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <SelectField
          label="Status"
          value={status}
          onChange={(event) =>
            setStatus(event.target.value as BookingStatus | 'all')
          }
        >
          {filters.map((item) => (
            <option key={item} value={item}>
              {item === 'all' ? 'All statuses' : BOOKING_STATUS_LABELS[item]}
            </option>
          ))}
        </SelectField>
      </div>
      <QueryGate state={bookings}>
        {(rows) =>
          rows.length === 0 ? (
            <p className="text-sm text-ink-soft">No bookings match.</p>
          ) : (
            <>
              <div className="flex flex-col gap-3 md:hidden">
                {rows.map((booking) => (
                  <BookingCard key={booking.id} booking={booking} />
                ))}
              </div>
              <div className="hidden overflow-hidden rounded-xl border border-line bg-card md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line text-ink-soft">
                    <tr>
                      <th className="px-3 py-3 font-medium">When</th>
                      <th className="px-3 py-3 font-medium">Customer</th>
                      <th className="px-3 py-3 font-medium">Vehicle</th>
                      <th className="px-3 py-3 font-medium">Work</th>
                      <th className="px-3 py-3 font-medium">Status</th>
                      <th className="px-3 py-3 font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((booking) => (
                      <tr
                        key={booking.id}
                        className="border-b border-line last:border-0"
                      >
                        <td className="px-3 py-3">
                          <Link
                            to={`/bookings/${booking.id}`}
                            className="font-medium text-brand"
                          >
                            {booking.scheduleLabel}
                          </Link>
                          <span className="block text-ink-soft">
                            {booking.publicReference}
                          </span>
                        </td>
                        <td className="px-3 py-3">{booking.customerName}</td>
                        <td className="px-3 py-3">
                          {booking.registrationNumber}
                        </td>
                        <td className="px-3 py-3">
                          {booking.items
                            .map((item) => item.serviceName)
                            .join(', ')}
                          <span className="block text-ink-soft">
                            {formatDuration(booking.durationMinutes)}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <StatusBadge
                            tone={bookingStatusTone(booking.status)}
                            label={BOOKING_STATUS_LABELS[booking.status]}
                          />
                        </td>
                        <td className="px-3 py-3">
                          {formatPence(booking.totalGrossPence)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )
        }
      </QueryGate>
    </div>
  );
}

function BookingCard({
  booking,
}: {
  booking: {
    id: string;
    scheduleLabel: string;
    publicReference: string;
    customerName: string;
    registrationNumber: string;
    status: BookingStatus;
    totalGrossPence: number;
    durationMinutes: number;
    items: Array<{ serviceName: string }>;
    payments: Array<{ status: keyof typeof PAYMENT_STATUS_LABELS }>;
  };
}) {
  const payment = booking.payments.at(-1);
  return (
    <Link to={`/bookings/${booking.id}`}>
      <Card className="px-3 py-3">
        <div className="flex items-start justify-between gap-3">
          <span>
            <span className="block font-medium">{booking.scheduleLabel}</span>
            <span className="block text-sm">
              {booking.customerName} · {booking.registrationNumber}
            </span>
            <span className="block text-sm text-ink-soft">
              {booking.items.map((item) => item.serviceName).join(', ')}
              {' · '}
              {formatDuration(booking.durationMinutes)}
            </span>
            <span className="block text-sm text-ink-soft">
              {booking.publicReference}
            </span>
          </span>
          <StatusBadge
            tone={bookingStatusTone(booking.status)}
            label={BOOKING_STATUS_LABELS[booking.status]}
          />
        </div>
        <p className="mt-2 flex items-center justify-between gap-3 text-sm">
          <span className="font-semibold">
            {formatPence(booking.totalGrossPence)}
          </span>
          {payment ? (
            <StatusBadge
              tone={paymentStatusTone(payment.status)}
              label={PAYMENT_STATUS_LABELS[payment.status]}
            />
          ) : null}
        </p>
      </Card>
    </Link>
  );
}
