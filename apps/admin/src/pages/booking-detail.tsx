import {
  BOOKING_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  bookingStatusTone,
  formatPence,
  paymentStatusTone,
} from '@brs/shared-types';
import {
  Alert,
  Button,
  Card,
  Dialog,
  QueryGate,
  SelectField,
  StatusBadge,
  TextField,
  useSubscribedQuery,
  useToast,
} from '@brs/ui';
import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useClient } from '../session.tsx';

const exceptionCopy: Record<string, string> = {
  slot_unavailable_after_payment:
    'Payment was taken, but the appointment was no longer free.',
  unmatched_provider_event: 'A payment event did not match a booking.',
  duplicate_succeeded_payment:
    'A second success arrived after the booking was already paid.',
  amount_mismatch: 'The payment amount did not match the booking.',
  provider_event_conflict:
    'A later payment event disagreed with a payment that had already succeeded.',
  paid_booking_cancelled:
    'A paid booking was cancelled. No refund has been recorded.',
};

export function BookingDetailPage() {
  const client = useClient();
  const { notify } = useToast();
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const load = useCallback(() => client.bookings.getById(id), [client, id]);
  const booking = useSubscribedQuery(client.subscribe, load);
  const [offlineMethod, setOfflineMethod] = useState('Cash');
  const [note, setNote] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>, success: string) {
    setError(null);
    try {
      await action();
      notify({ title: success, tone: 'success' });
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'That change was not saved.',
      );
    }
  }

  return (
    <QueryGate state={booking}>
      {(current) => (
        <div className="flex flex-col gap-4">
          <Link to="/bookings" className="text-sm font-medium text-brand">
            All bookings
          </Link>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">
                {current.publicReference}
              </h1>
              <p className="text-sm text-ink-soft">{current.scheduleLabel}</p>
            </div>
            <StatusBadge
              tone={bookingStatusTone(current.status)}
              label={BOOKING_STATUS_LABELS[current.status]}
            />
          </div>
          {error ? <Alert tone="danger">{error}</Alert> : null}
          {current.exceptions
            .filter((item) => item.status === 'open')
            .map((item) => (
              <Alert key={item.id} tone="warning">
                <p>{exceptionCopy[item.reason] ?? item.reason}</p>
                <div className="mt-3 flex flex-col gap-2">
                  <TextField
                    label="Resolution note"
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                  />
                  <Button
                    variant="secondary"
                    onClick={() =>
                      void run(
                        () => client.payments.resolveException(item.id, note),
                        'Exception resolved',
                      )
                    }
                  >
                    Resolve
                  </Button>
                </div>
              </Alert>
            ))}
          <Card className="grid gap-3 p-4 sm:grid-cols-2">
            <p>
              <span className="block text-sm text-ink-soft">Customer</span>
              {current.customerName}
              <span className="block text-sm">{current.customerEmail}</span>
              <span className="block text-sm">{current.customerPhone}</span>
            </p>
            <p>
              <span className="block text-sm text-ink-soft">Vehicle</span>
              {current.registrationNumber}
              <span className="block text-sm">{current.vehicleLabel}</span>
            </p>
          </Card>
          <Card className="p-4">
            {current.items.map((item) => (
              <p
                key={item.serviceId}
                className="flex justify-between gap-3 py-1 text-sm"
              >
                <span>
                  {item.serviceName}
                  <span className="block text-ink-soft">
                    {item.durationMinutes} min
                  </span>
                </span>
                <span>{formatPence(item.grossPence)}</span>
              </p>
            ))}
            <p className="mt-2 flex justify-between border-t border-line pt-2 font-semibold">
              <span>Total, including VAT</span>
              <span>{formatPence(current.totalGrossPence)}</span>
            </p>
          </Card>
          <Card className="flex flex-col gap-3 p-4">
            <h2 className="font-semibold">Payment</h2>
            {current.payments.map((payment) => (
              <div
                key={payment.id}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <span>
                  {payment.method === 'offline'
                    ? payment.offlineMethod
                    : 'Online demonstration'}
                  <span className="block text-ink-soft">
                    {payment.provider
                      ? `Provider ${payment.provider}`
                      : 'No card provider'}
                  </span>
                </span>
                <StatusBadge
                  tone={paymentStatusTone(payment.status)}
                  label={PAYMENT_STATUS_LABELS[payment.status]}
                />
              </div>
            ))}
            {current.payments.some(
              (payment) =>
                payment.method === 'offline' && payment.status === 'pending',
            ) ? (
              <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                <SelectField
                  label="How it was taken"
                  value={offlineMethod}
                  onChange={(event) => setOfflineMethod(event.target.value)}
                >
                  <option>Cash</option>
                  <option>Bank transfer</option>
                  <option>Card terminal</option>
                </SelectField>
                <Button
                  onClick={() =>
                    void run(
                      () =>
                        client.payments.recordOffline(
                          current.id,
                          offlineMethod,
                        ),
                      'Payment recorded',
                    )
                  }
                >
                  Record payment
                </Button>
              </div>
            ) : null}
          </Card>
          <Card className="p-4">
            <h2 className="font-semibold">History</h2>
            <ol className="mt-3 flex flex-col gap-3">
              {current.history.map((item) => (
                <li key={item.id} className="text-sm">
                  <span className="font-medium">
                    {BOOKING_STATUS_LABELS[item.toStatus]}
                  </span>
                  <span className="block text-ink-soft">
                    {item.actorType}
                    {item.reason ? ` · ${item.reason}` : ''}
                  </span>
                </li>
              ))}
            </ol>
          </Card>
          <div className="flex flex-col gap-2 sm:flex-row">
            {current.status === 'confirmed' ? (
              <Button
                onClick={() =>
                  void run(
                    () =>
                      client.bookings.transition(
                        current.id,
                        'completed',
                        'Work finished',
                      ),
                    'Marked complete',
                  )
                }
              >
                Mark complete
              </Button>
            ) : null}
            {current.status === 'pending_payment' ||
            current.status === 'confirmed' ? (
              <Button variant="danger" onClick={() => setCancelOpen(true)}>
                Cancel booking
              </Button>
            ) : null}
            <Button variant="ghost" onClick={() => navigate('/bookings')}>
              Back
            </Button>
          </div>
          <Dialog
            open={cancelOpen}
            title="Cancel this booking?"
            description="The time is released. A succeeded payment stays recorded and is flagged for a person to resolve."
            onClose={() => setCancelOpen(false)}
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <Button variant="secondary" onClick={() => setCancelOpen(false)}>
                Keep booking
              </Button>
              <Button
                variant="danger"
                onClick={() =>
                  void run(
                    () =>
                      client.bookings.transition(
                        current.id,
                        'cancelled',
                        'Cancelled by the workshop',
                      ),
                    'Booking cancelled',
                  ).then(() => setCancelOpen(false))
                }
              >
                Cancel booking
              </Button>
            </div>
          </Dialog>
        </div>
      )}
    </QueryGate>
  );
}
