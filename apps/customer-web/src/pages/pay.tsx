import { formatPence } from '@brs/shared-types';
import {
  Alert,
  Button,
  Card,
  QueryGate,
  TextField,
  useSubscribedQuery,
} from '@brs/ui';
import { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { FocusFrame } from '../shell.tsx';
import { useClient } from '../session.tsx';

const SUCCESS_CARD = '4242424242424242';
const DECLINE_CARD = '4000000000000002';

export function PayPage() {
  const client = useClient();
  const navigate = useNavigate();
  const { reference = '' } = useParams();
  const load = useCallback(
    () => client.bookings.getKnown(reference),
    [client, reference],
  );
  const booking = useSubscribedQuery(client.subscribe, load);
  const [name, setName] = useState('');
  const [number, setNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function pay(forceDecline = false) {
    const current = booking.data;
    if (!current) return;
    const digits = number.replace(/\s/g, '');
    if (
      !forceDecline &&
      (name.trim().length < 2 ||
        digits.length < 16 ||
        expiry.length < 4 ||
        code.length < 3)
    ) {
      setError(
        'Enter the demonstration card details to continue. Nothing is stored.',
      );
      return;
    }
    const outcome =
      forceDecline || digits === DECLINE_CARD
        ? 'failed'
        : digits === SUCCESS_CARD
          ? 'succeeded'
          : null;
    if (!outcome) {
      setError(
        'Use 4242 4242 4242 4242 for a successful payment, or 4000 0000 0000 0002 for a decline.',
      );
      return;
    }
    setBusy(true);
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
          'The demonstration payment was declined. The appointment is still held. Try the successful card.',
        );
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Payment could not be completed.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <FocusFrame
      title="Payment"
      step="Demonstration only"
      onBack={() => navigate('/book')}
    >
      <QueryGate state={booking}>
        {(current) => (
          <div className="flex flex-col gap-4">
            <Card className="p-4">
              <p className="text-sm text-ink-soft">{current.publicReference}</p>
              <p className="mt-1 text-2xl font-semibold">
                {formatPence(current.totalGrossPence)}
              </p>
              <p className="mt-1 text-sm text-ink-soft">
                {current.scheduleLabel}
              </p>
            </Card>
            <Alert tone="info">
              This does not charge a card. The booking is confirmed only after
              the demonstration payment service accepts it. Card details stay in
              this form and are not saved.
            </Alert>
            {error ? <Alert tone="danger">{error}</Alert> : null}
            <Card className="flex flex-col gap-3 p-4">
              <TextField
                label="Name on card"
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="cc-name"
              />
              <TextField
                label="Card number"
                inputMode="numeric"
                value={number}
                onChange={(event) => setNumber(event.target.value)}
                autoComplete="off"
              />
              <div className="grid grid-cols-2 gap-3">
                <TextField
                  label="Expiry"
                  placeholder="MM/YY"
                  value={expiry}
                  onChange={(event) => setExpiry(event.target.value)}
                  autoComplete="off"
                />
                <TextField
                  label="Security code"
                  inputMode="numeric"
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  autoComplete="off"
                />
              </div>
              <Button fullWidth busy={busy} onClick={() => void pay(false)}>
                Pay {formatPence(current.totalGrossPence)}
              </Button>
              <button
                type="button"
                className="min-h-11 text-sm text-ink-soft underline"
                onClick={() => void pay(true)}
              >
                Preview a declined payment
              </button>
            </Card>
          </div>
        )}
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
  const booking = useSubscribedQuery(client.subscribe, load);
  return (
    <FocusFrame title="Booking" onBack={() => navigate('/bookings')}>
      <QueryGate state={booking}>
        {(current) => (
          <Card className="flex flex-col gap-3 p-4">
            <p className="text-sm font-medium text-brand">
              {current.status === 'confirmed'
                ? 'Visit confirmed'
                : 'Payment not confirmed yet'}
            </p>
            <h1 className="text-2xl font-semibold tracking-tight">
              {current.publicReference}
            </h1>
            <p className="text-sm text-ink-soft">{current.scheduleLabel}</p>
            <p className="text-sm">
              {current.registrationNumber} · {current.customerName}
            </p>
            <ul className="text-sm">
              {current.items.map((item) => (
                <li
                  key={item.serviceId}
                  className="flex justify-between gap-3 py-1"
                >
                  <span>{item.serviceName}</span>
                  <span>{formatPence(item.grossPence)}</span>
                </li>
              ))}
            </ul>
            <p className="font-semibold">
              Total {formatPence(current.totalGrossPence)}, including VAT
            </p>
            <p className="text-sm text-ink-soft">
              {current.status === 'confirmed'
                ? 'The workshop has this visit. Bring this reference with you.'
                : 'The appointment stays held until payment succeeds or the hold expires.'}
            </p>
          </Card>
        )}
      </QueryGate>
    </FocusFrame>
  );
}
