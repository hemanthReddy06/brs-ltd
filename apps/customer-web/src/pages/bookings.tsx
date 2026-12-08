import {
  BOOKING_STATUS_LABELS,
  bookingStatusTone,
  formatPence,
  type BookingStatus,
} from '@brs/shared-types';
import type { BookingView } from '@brs/api-client';
import {
  Alert,
  Button,
  EmptyState,
  QueryGate,
  Skeleton,
  StatusBadge,
  TextField,
  useSubscribedQuery,
} from '@brs/ui';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useClient, useSession } from '../session.tsx';

export function BookingsPage() {
  const client = useClient();
  const { user, ready, sessionEnded } = useSession();
  const load = useCallback(() => client.bookings.listMine(), [client]);
  const mine = useSubscribedQuery(client.subscribe, load);
  const [reference, setReference] = useState('');
  const [email, setEmail] = useState(user?.email ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [lookupOpen, setLookupOpen] = useState(false);
  useEffect(() => {
    if (!ready) return;
    if (user?.email) setEmail((current) => current || user.email);
    if (!user) setLookupOpen(true);
  }, [ready, user]);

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
    <div className="flex flex-col gap-8 px-4 py-6 md:px-6 md:py-10">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight">My bookings</h1>
        <p className="mt-2 text-sm text-ink-soft">
          Upcoming and previous visits for this account. Guest bookings can be
          found with the reference and email from checkout.
        </p>
      </div>
      {sessionEnded ? (
        <Alert tone="warning">
          Your session ended. Sign in again to see this account&apos;s visits.
        </Alert>
      ) : null}
      {!ready ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          <span className="sr-only">Loading your bookings</span>
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      ) : user ? (
        <QueryGate state={mine}>
          {(bookings) => <BookingLists bookings={bookings} />}
        </QueryGate>
      ) : (
        <EmptyState
          title="Sign in to see your visits"
          description="You can still look up a guest booking with its reference."
          action={
            <Link to="/account" className="text-sm font-medium text-brand">
              Go to account
            </Link>
          }
        />
      )}
      <section className="max-w-lg rounded-lg border border-line bg-card p-4">
        <button
          type="button"
          className="min-h-11 text-left text-sm font-semibold"
          aria-expanded={lookupOpen}
          onClick={() => setLookupOpen((open) => !open)}
        >
          Find a booking
        </button>
        {lookupOpen ? (
          <form
            className="mt-3 flex flex-col gap-3"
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
        ) : null}
      </section>
    </div>
  );
}

function BookingLists({ bookings }: { bookings: BookingView[] }) {
  const now = Date.now();
  const upcoming = bookings
    .filter(
      (booking) =>
        isUpcoming(booking.status) && Date.parse(booking.startsAt) >= now,
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const upcomingIds = new Set(upcoming.map((booking) => booking.id));
  const previous = bookings.filter((booking) => !upcomingIds.has(booking.id));

  if (bookings.length === 0) {
    return (
      <EmptyState
        title="No bookings yet"
        description="When you book while signed in, the visit appears here."
        action={
          <Link to="/book" className="text-sm font-medium text-brand">
            Book a service
          </Link>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <BookingGroup
        title="Upcoming"
        bookings={upcoming}
        empty="No upcoming visits."
      />
      <BookingGroup
        title="Previous"
        bookings={previous}
        empty="No earlier visits."
      />
    </div>
  );
}

function isUpcoming(status: BookingStatus) {
  return status === 'confirmed' || status === 'pending_payment';
}

function BookingGroup({
  title,
  bookings,
  empty,
}: {
  title: string;
  bookings: BookingView[];
  empty: string;
}) {
  return (
    <section>
      <h2 className="text-lg font-semibold">{title}</h2>
      {bookings.length === 0 ? (
        <p className="mt-2 text-sm text-ink-soft">{empty}</p>
      ) : (
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          {bookings.map((booking) => (
            <article
              key={booking.id}
              className="flex flex-col gap-3 rounded-lg border border-line bg-card p-4 shadow-[var(--shadow-card)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{booking.scheduleLabel}</p>
                  <p className="text-sm text-ink-soft">
                    {booking.publicReference}
                  </p>
                </div>
                <StatusBadge
                  tone={bookingStatusTone(booking.status)}
                  label={BOOKING_STATUS_LABELS[booking.status]}
                />
              </div>
              <p className="text-sm">
                {booking.items.map((item) => item.serviceName).join(', ')}
              </p>
              <p className="text-sm text-ink-soft">
                {booking.registrationNumber}
                {booking.vehicleLabel ? ` · ${booking.vehicleLabel}` : ''}
              </p>
              <div className="mt-auto flex items-center justify-between gap-3">
                <p className="font-semibold">
                  {formatPence(booking.totalGrossPence)}
                </p>
                <Link
                  to={`/book/confirmation/${booking.publicReference}`}
                  className="inline-flex min-h-11 items-center text-sm font-medium text-brand"
                >
                  View details
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
