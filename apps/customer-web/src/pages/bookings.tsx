import {
  BOOKING_STATUS_LABELS,
  bookingStatusTone,
  formatPence,
} from '@brs/shared-types';
import {
  Alert,
  Button,
  Card,
  EmptyState,
  QueryGate,
  StatusBadge,
  TextField,
  useSubscribedQuery,
} from '@brs/ui';
import { useCallback, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useClient, useSession } from '../session.tsx';

export function BookingsPage() {
  const client = useClient();
  const { user } = useSession();
  const load = useCallback(() => client.bookings.listMine(), [client]);
  const mine = useSubscribedQuery(client.subscribe, load);
  const [reference, setReference] = useState('');
  const [email, setEmail] = useState(user?.email ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function lookup(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const booking = await client.bookings.lookup({ reference, email });
      window.location.assign(`/book/confirmation/${booking.publicReference}`);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'Booking was not found.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Bookings</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Look up a visit with the reference and email used at checkout.
        </p>
      </div>
      <Card className="p-4">
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => void lookup(event)}
        >
          <TextField
            label="Booking reference"
            value={reference}
            onChange={(event) => setReference(event.target.value)}
          />
          <TextField
            label="Email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          {error ? <Alert tone="danger">{error}</Alert> : null}
          <Button type="submit" busy={busy}>
            Find booking
          </Button>
        </form>
      </Card>
      {user ? (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Your visits</h2>
          <QueryGate state={mine}>
            {(bookings) =>
              bookings.length === 0 ? (
                <EmptyState
                  title="No bookings yet"
                  description="When you book while signed in, the visit appears here."
                  action={
                    <Link to="/book" className="text-sm font-medium text-brand">
                      Book a service
                    </Link>
                  }
                />
              ) : (
                <div className="flex flex-col gap-3">
                  {bookings.map((booking) => (
                    <Card key={booking.id} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium">
                            {booking.publicReference}
                          </p>
                          <p className="text-sm text-ink-soft">
                            {booking.scheduleLabel}
                          </p>
                          <p className="mt-1 text-sm">
                            {booking.items
                              .map((item) => item.serviceName)
                              .join(', ')}
                          </p>
                        </div>
                        <StatusBadge
                          tone={bookingStatusTone(booking.status)}
                          label={BOOKING_STATUS_LABELS[booking.status]}
                        />
                      </div>
                      <p className="mt-3 text-sm font-semibold">
                        {formatPence(booking.totalGrossPence)}
                      </p>
                    </Card>
                  ))}
                </div>
              )
            }
          </QueryGate>
        </section>
      ) : null}
    </div>
  );
}
