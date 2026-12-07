import { BOOKING_STATUS_LABELS, bookingStatusTone } from '@brs/shared-types';
import {
  Card,
  QueryGate,
  SearchField,
  StatusBadge,
  useSubscribedQuery,
} from '@brs/ui';
import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useClient } from '../session.tsx';

export function CustomersPage() {
  const client = useClient();
  const [query, setQuery] = useState('');
  const load = useCallback(() => client.customers.list(query), [client, query]);
  const customers = useSubscribedQuery(client.subscribe, load);
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Customers</h1>
      <SearchField
        label="Search name, email, phone or registration"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <QueryGate state={customers}>
        {(rows) => (
          <div className="flex flex-col gap-3">
            {rows.map((customer) => (
              <Link key={customer.id} to={`/customers/${customer.id}`}>
                <Card className="p-4">
                  <p className="font-medium">
                    {customer.givenName} {customer.familyName}
                  </p>
                  <p className="text-sm text-ink-soft">{customer.email}</p>
                  <p className="text-sm text-ink-soft">{customer.phone}</p>
                  <p className="mt-1 text-sm">
                    {customer.registrations.join(', ') || 'No vehicle recorded'}
                  </p>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </QueryGate>
    </div>
  );
}

export function CustomerDetailPage() {
  const client = useClient();
  const { id = '' } = useParams();
  const load = useCallback(() => client.customers.get(id), [client, id]);
  const customer = useSubscribedQuery(client.subscribe, load);
  return (
    <QueryGate state={customer}>
      {(data) => (
        <div className="flex flex-col gap-4">
          <Link to="/customers" className="text-sm font-medium text-brand">
            All customers
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">
            {data.customer.givenName} {data.customer.familyName}
          </h1>
          <Card className="p-4 text-sm">
            <p>{data.customer.email}</p>
            <p>{data.customer.phone}</p>
          </Card>
          <section>
            <h2 className="mb-2 font-semibold">Vehicles</h2>
            <div className="flex flex-col gap-2">
              {data.vehicles.map((vehicle) => (
                <Card key={vehicle.id} className="p-4 text-sm">
                  <p className="font-medium">{vehicle.registrationNumber}</p>
                  <p className="text-ink-soft">{vehicle.label}</p>
                </Card>
              ))}
            </div>
          </section>
          <section>
            <h2 className="mb-2 font-semibold">Bookings</h2>
            <div className="flex flex-col gap-2">
              {data.bookings.map((booking) => (
                <Link key={booking.id} to={`/bookings/${booking.id}`}>
                  <Card className="flex items-center justify-between gap-3 p-4 text-sm">
                    <span>
                      <span className="block font-medium">
                        {booking.publicReference}
                      </span>
                      <span className="text-ink-soft">
                        {booking.scheduleLabel}
                      </span>
                    </span>
                    <StatusBadge
                      tone={bookingStatusTone(booking.status)}
                      label={BOOKING_STATUS_LABELS[booking.status]}
                    />
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        </div>
      )}
    </QueryGate>
  );
}
