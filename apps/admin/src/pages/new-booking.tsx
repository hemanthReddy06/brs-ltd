import { formatDisplayDate, formatTime } from '@brs/api-client';
import { DEMO_OFFLINE_METHODS, formatPence } from '@brs/shared-types';
import {
  Alert,
  Button,
  Card,
  QueryGate,
  RadioGroup,
  SearchField,
  TextField,
  cx,
  useSubscribedQuery,
} from '@brs/ui';
import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router';
import { useClient } from '../session.tsx';

export function NewBookingPage() {
  const client = useClient();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [givenName, setGivenName] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [registration, setRegistration] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [date, setDate] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [offlineMethod, setOfflineMethod] = useState<string>(
    DEMO_OFFLINE_METHODS[0],
  );
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'succeeded'>(
    'pending',
  );
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const customersQuery = useCallback(
    () => client.customers.list(query),
    [client, query],
  );
  const customers = useSubscribedQuery(client.subscribe, customersQuery);
  const catalogueQuery = useCallback(
    () => client.catalogue.listPublic(),
    [client],
  );
  const catalogue = useSubscribedQuery(client.subscribe, catalogueQuery);
  const datesQuery = useCallback(
    () =>
      selected.length
        ? client.availability.listDates(selected)
        : Promise.resolve([]),
    [client, selected],
  );
  const dates = useSubscribedQuery(client.subscribe, datesQuery);
  const slotsQuery = useCallback(
    () =>
      date && selected.length
        ? client.availability.listSlots(date, selected)
        : Promise.resolve([]),
    [client, date, selected],
  );
  const slots = useSubscribedQuery(client.subscribe, slotsQuery);
  const profileQuery = useCallback(
    () => client.workshops.getPrimary(),
    [client],
  );
  const profile = useSubscribedQuery(client.subscribe, profileQuery);
  const vehiclesQuery = useCallback(
    () =>
      customerId
        ? client.vehicles.listForCustomer(customerId)
        : Promise.resolve([]),
    [client, customerId],
  );
  const vehicles = useSubscribedQuery(client.subscribe, vehiclesQuery);

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const booking = await client.bookings.createManual({
        customerId,
        customer: customerId ? null : { givenName, familyName, email, phone },
        vehicleId: null,
        vehicle: { registrationNumber: registration },
        workshopServiceIds: selected,
        startsAt,
        offlineMethod,
        paymentStatus,
        ...(notes ? { notes } : {}),
      });
      navigate(`/bookings/${booking.id}`);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'The booking was not created.',
      );
    } finally {
      setBusy(false);
    }
  }

  const timezone = profile.data?.timezone ?? 'Europe/London';

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">New booking</h1>
      <p className="text-sm text-ink-soft">
        The visit is confirmed immediately. Record whether the workshop has
        already been paid.
      </p>
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <Card className="flex flex-col gap-3 p-4">
        <h2 className="font-semibold">Customer</h2>
        <SearchField
          label="Search customers"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <QueryGate state={customers}>
          {(rows) => (
            <div className="flex max-h-48 flex-col gap-2 overflow-auto">
              {rows.slice(0, 6).map((customer) => (
                <button
                  key={customer.id}
                  type="button"
                  className={cx(
                    'min-h-11 rounded-lg border px-3 py-2 text-left text-sm',
                    customerId === customer.id
                      ? 'border-brand bg-brand-soft'
                      : 'border-line',
                  )}
                  onClick={() => {
                    setCustomerId(customer.id);
                    const registrationNumber = customer.registrations[0];
                    if (registrationNumber) setRegistration(registrationNumber);
                  }}
                >
                  {customer.givenName} {customer.familyName}
                  <span className="block text-ink-soft">{customer.email}</span>
                </button>
              ))}
            </div>
          )}
        </QueryGate>
        <button
          type="button"
          className="text-left text-sm font-medium text-brand"
          onClick={() => setCustomerId(null)}
        >
          Enter a new customer
        </button>
        {!customerId ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              label="First name"
              value={givenName}
              onChange={(event) => setGivenName(event.target.value)}
            />
            <TextField
              label="Last name"
              value={familyName}
              onChange={(event) => setFamilyName(event.target.value)}
            />
            <TextField
              label="Email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <TextField
              label="Mobile number"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          </div>
        ) : null}
      </Card>
      <Card className="flex flex-col gap-3 p-4">
        <h2 className="font-semibold">Vehicle</h2>
        {vehicles.data && vehicles.data.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {vehicles.data.map((vehicle) => (
              <button
                key={vehicle.id}
                type="button"
                className="min-h-11 rounded-lg border border-line px-3 text-sm"
                onClick={() => setRegistration(vehicle.registrationNumber)}
              >
                {vehicle.registrationNumber}
              </button>
            ))}
          </div>
        ) : null}
        <TextField
          label="Registration"
          value={registration}
          onChange={(event) => setRegistration(event.target.value)}
        />
      </Card>
      <Card className="flex flex-col gap-3 p-4">
        <h2 className="font-semibold">Services</h2>
        <QueryGate state={catalogue}>
          {(categories) => (
            <div className="flex flex-col gap-2">
              {categories.flatMap((category) =>
                category.services.map((service) => {
                  const active = selected.includes(service.workshopServiceId);
                  return (
                    <button
                      key={service.workshopServiceId}
                      type="button"
                      aria-pressed={active}
                      className={cx(
                        'flex min-h-11 items-center justify-between rounded-lg border px-3 py-2 text-left text-sm',
                        active ? 'border-brand bg-brand-soft' : 'border-line',
                      )}
                      onClick={() => {
                        setStartsAt('');
                        setSelected((current) =>
                          current.includes(service.workshopServiceId)
                            ? current.filter(
                                (id) => id !== service.workshopServiceId,
                              )
                            : [...current, service.workshopServiceId],
                        );
                      }}
                    >
                      <span>{service.name}</span>
                      <span>{formatPence(service.grossPricePence)}</span>
                    </button>
                  );
                }),
              )}
            </div>
          )}
        </QueryGate>
      </Card>
      <Card className="flex flex-col gap-3 p-4">
        <h2 className="font-semibold">Time</h2>
        <div className="flex gap-2 overflow-x-auto">
          {dates.data?.map((item) => (
            <button
              key={item.date}
              type="button"
              disabled={item.state !== 'open'}
              className={cx(
                'min-h-16 min-w-16 shrink-0 rounded-lg border text-xs disabled:opacity-40',
                date === item.date
                  ? 'border-brand bg-brand text-white'
                  : 'border-line',
              )}
              onClick={() => {
                setDate(item.date);
                setStartsAt('');
              }}
            >
              {formatDisplayDate(item.date, timezone)}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {slots.data?.map((slot) => (
            <button
              key={slot.startsAt}
              type="button"
              className={cx(
                'min-h-11 rounded-lg border text-sm',
                startsAt === slot.startsAt
                  ? 'border-brand bg-brand text-white'
                  : 'border-line',
              )}
              onClick={() => setStartsAt(slot.startsAt)}
            >
              {formatTime(slot.startsAt, timezone)}
            </button>
          ))}
        </div>
      </Card>
      <Card className="flex flex-col gap-3 p-4">
        <RadioGroup
          label="Payment"
          name="payment"
          value={paymentStatus}
          onChange={(value) =>
            setPaymentStatus(value === 'succeeded' ? 'succeeded' : 'pending')
          }
          options={[
            {
              value: 'pending',
              label: 'Still to collect',
              description:
                'The visit is confirmed and the payment stays pending.',
            },
            {
              value: 'succeeded',
              label: 'Already taken',
              description: 'Record the money without creating a card payment.',
            },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          {DEMO_OFFLINE_METHODS.map((method) => (
            <button
              key={method}
              type="button"
              className={cx(
                'min-h-11 rounded-lg border px-3 text-sm',
                offlineMethod === method
                  ? 'border-brand bg-brand-soft'
                  : 'border-line',
              )}
              onClick={() => setOfflineMethod(method)}
            >
              {method}
            </button>
          ))}
        </div>
        <TextField
          label="Notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          hint="Optional"
        />
      </Card>
      <Button fullWidth busy={busy} onClick={() => void create()}>
        Create booking
      </Button>
    </div>
  );
}
