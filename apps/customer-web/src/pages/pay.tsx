import {
  BOOKING_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  bookingStatusTone,
  formatPence,
} from '@brs/shared-types';
import {
  Alert,
  Button,
  QueryGate,
  StatusBadge,
  useSubscribedQuery,
} from '@brs/ui';
import { Check } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { AddressLines } from '../components/address-lines.tsx';
import { formatAddress } from '../components/workshop.ts';
import { FocusFrame } from '../shell.tsx';
import { useClient } from '../session.tsx';

export function PayPage() {
  const client = useClient();
  const navigate = useNavigate();
  const { reference = '' } = useParams();
  const load = useCallback(
    () => client.bookings.getKnown(reference),
    [client, reference],
  );
  const workshopQuery = useCallback(
    () => client.workshops.getPrimary(),
    [client],
  );
  const booking = useSubscribedQuery(client.subscribe, load);
  const workshop = useSubscribedQuery(client.subscribe, workshopQuery);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'succeeded' | 'failed' | null>(null);

  async function pay(outcome: 'succeeded' | 'failed') {
    const current = booking.data;
    if (!current) return;
    setBusy(outcome);
    setError(null);
    try {
      const updated = await client.payments.completeDemoCheckout(
        current.id,
        outcome,
        crypto.randomUUID(),
      );
      if (updated.status === 'confirmed')
        navigate(`/book/confirmation/${updated.publicReference}`);
      else
        setError(
          'The demonstration payment was declined. The appointment is still held.',
        );
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Payment could not be completed.',
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <FocusFrame
      title="Payment"
      description="This is a demonstration. No card is requested and nothing is charged."
      onBack={() => navigate('/bookings')}
    >
      <QueryGate state={booking}>
        {(current) => {
          const payment = current.payments.at(-1);
          return (
            <div className="flex max-w-lg flex-col gap-4">
              <section className="rounded-lg border border-line bg-card p-4">
                <p className="text-sm text-ink-soft">
                  {current.publicReference}
                </p>
                <p className="mt-1 text-3xl font-semibold">
                  {formatPence(current.totalGrossPence)}
                </p>
                <p className="mt-1 text-sm text-ink-soft">
                  {current.scheduleLabel}
                </p>
                <p className="mt-3 text-sm">
                  {current.registrationNumber}
                  {current.vehicleLabel ? ` · ${current.vehicleLabel}` : ''}
                </p>
                <ul className="mt-3 flex flex-col gap-1 text-sm">
                  {current.items.map((item) => (
                    <li
                      key={item.workshopServiceId}
                      className="flex justify-between gap-3"
                    >
                      <span>{item.serviceName}</span>
                      <span>{formatPence(item.grossPence)}</span>
                    </li>
                  ))}
                </ul>
                {workshop.data ? (
                  <p className="mt-3 text-sm text-ink-soft">
                    {workshop.data.name}. {formatAddress(workshop.data)}.
                  </p>
                ) : null}
              </section>
              <Alert tone="info">
                Choose a demonstration result. The visit is confirmed only after
                the payment service accepts it.
              </Alert>
              {error ? <Alert tone="danger">{error}</Alert> : null}
              {current.status === 'confirmed' ? (
                <Button
                  fullWidth
                  onClick={() =>
                    navigate(`/book/confirmation/${current.publicReference}`)
                  }
                >
                  View confirmation
                </Button>
              ) : (
                <div className="flex flex-col gap-2">
                  <Button
                    fullWidth
                    busy={busy === 'succeeded'}
                    disabled={busy !== null}
                    onClick={() => void pay('succeeded')}
                  >
                    Simulate successful payment
                  </Button>
                  <Button
                    fullWidth
                    variant="secondary"
                    busy={busy === 'failed'}
                    disabled={busy !== null}
                    onClick={() => void pay('failed')}
                  >
                    Simulate declined payment
                  </Button>
                </div>
              )}
              {payment ? (
                <p className="text-sm text-ink-soft">
                  Latest payment: {PAYMENT_STATUS_LABELS[payment.status]}
                </p>
              ) : null}
            </div>
          );
        }}
      </QueryGate>
    </FocusFrame>
  );
}

export function ConfirmationPage() {
  const client = useClient();
  const navigate = useNavigate();
  const { reference = '' } = useParams();
  const load = useCallback(
    () => client.bookings.getKnown(reference),
    [client, reference],
  );
  const workshopQuery = useCallback(
    () => client.workshops.getPrimary(),
    [client],
  );
  const booking = useSubscribedQuery(client.subscribe, load);
  const workshop = useSubscribedQuery(client.subscribe, workshopQuery);
  return (
    <FocusFrame title="Your visit" heading={false} onBack={() => navigate('/')}>
      <QueryGate state={booking}>
        {(current) => {
          const confirmed = current.status === 'confirmed';
          const payment = current.payments.at(-1);
          return (
            <div className="mx-auto flex max-w-lg flex-col gap-5">
              <div className="flex flex-col items-start gap-3">
                <span className="inline-flex size-12 items-center justify-center rounded-full bg-brand-soft text-brand">
                  <Check className="size-6" aria-hidden="true" />
                </span>
                <h2 className="text-2xl font-semibold tracking-tight">
                  {confirmed
                    ? 'You are booked in'
                    : 'Payment has not confirmed this visit yet'}
                </h2>
                <p className="text-3xl font-semibold tracking-tight">
                  {current.publicReference}
                </p>
                <StatusBadge
                  tone={bookingStatusTone(current.status)}
                  label={BOOKING_STATUS_LABELS[current.status]}
                />
              </div>
              <section className="rounded-lg border border-line bg-card p-4 text-sm">
                <p className="text-lg font-semibold">{current.scheduleLabel}</p>
                <p className="mt-2">
                  {current.registrationNumber}
                  {current.vehicleLabel ? ` · ${current.vehicleLabel}` : ''}
                </p>
                <p className="text-ink-soft">{current.customerName}</p>
                {workshop.data ? (
                  <AddressLines
                    className="mt-3 text-ink-soft"
                    profile={workshop.data}
                  />
                ) : null}
                <ul className="mt-4 flex flex-col gap-2 border-t border-line pt-3">
                  {current.items.map((item) => (
                    <li
                      key={item.workshopServiceId}
                      className="flex justify-between gap-3"
                    >
                      <span>{item.serviceName}</span>
                      <span>{formatPence(item.grossPence)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 flex justify-between gap-3 font-semibold">
                  <span>{confirmed ? 'Total paid' : 'Total'}</span>
                  <span>{formatPence(current.totalGrossPence)}</span>
                </p>
                <p className="mt-1 text-ink-soft">
                  {payment
                    ? PAYMENT_STATUS_LABELS[payment.status]
                    : 'No payment recorded'}
                  . Price includes VAT.
                </p>
              </section>
              <p className="text-sm text-ink-soft">
                {confirmed
                  ? 'The workshop has this visit. Bring the reference with you.'
                  : 'The appointment stays held until payment succeeds or the hold expires.'}
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Link
                  to="/bookings"
                  className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand px-4 text-sm font-medium text-white"
                >
                  View booking
                </Link>
                <Link
                  to="/"
                  className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line bg-card px-4 text-sm font-medium"
                >
                  Return home
                </Link>
              </div>
            </div>
          );
        }}
      </QueryGate>
    </FocusFrame>
  );
}
