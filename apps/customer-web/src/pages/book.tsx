import {
  formatDisplayDate,
  formatTime,
  type CatalogueService,
} from '@brs/api-client';
import { formatDuration, formatPence } from '@brs/shared-types';
import {
  Alert,
  Button,
  Card,
  Checkbox,
  QueryGate,
  Skeleton,
  TextField,
  cx,
  useSubscribedQuery,
} from '@brs/ui';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { FocusFrame } from '../shell.tsx';
import { useClient, useSession } from '../session.tsx';

const steps = ['Services', 'Vehicle', 'Time', 'Your details'] as const;

export function BookPage() {
  const client = useClient();
  const { user } = useSession();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [seeded, setSeeded] = useState(false);
  const [vehicleMode, setVehicleMode] = useState<'existing' | 'new'>('new');
  const [vehicleId, setVehicleId] = useState('');
  const [registration, setRegistration] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [date, setDate] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [givenName, setGivenName] = useState(user?.givenName ?? '');
  const [familyName, setFamilyName] = useState(user?.familyName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState('');
  const [createAccount, setCreateAccount] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const catalogueQuery = useCallback(
    () => client.catalogue.listPublic(),
    [client],
  );
  const catalogue = useSubscribedQuery(client.subscribe, catalogueQuery);
  const services = useMemo(
    () => catalogue.data?.flatMap((category) => category.services) ?? [],
    [catalogue.data],
  );
  const quoteQuery = useCallback(
    () =>
      selected.length > 0
        ? client.catalogue.quote(selected)
        : Promise.resolve(null),
    [client, selected],
  );
  const quote = useSubscribedQuery(client.subscribe, quoteQuery);
  const datesQuery = useCallback(
    () =>
      selected.length > 0
        ? client.availability.listDates(selected)
        : Promise.resolve([]),
    [client, selected],
  );
  const dates = useSubscribedQuery(client.subscribe, datesQuery);
  const slotsQuery = useCallback(
    () =>
      date && selected.length > 0
        ? client.availability.listSlots(date, selected)
        : Promise.resolve([]),
    [client, date, selected],
  );
  const slots = useSubscribedQuery(client.subscribe, slotsQuery);
  const vehiclesQuery = useCallback(
    () =>
      user?.customerId
        ? client.vehicles.listForCustomer(user.customerId)
        : Promise.resolve([]),
    [client, user?.customerId],
  );
  const vehicles = useSubscribedQuery(client.subscribe, vehiclesQuery);
  const profileQuery = useCallback(
    () => client.workshops.getPrimary(),
    [client],
  );
  const profile = useSubscribedQuery(client.subscribe, profileQuery);

  useEffect(() => {
    if (seeded || services.length === 0) return;
    const slug = params.get('service');
    const match = slug
      ? services.find((service) => service.slug === slug)
      : undefined;
    if (match) setSelected([match.workshopServiceId]);
    setSeeded(true);
  }, [params, seeded, services]);

  useEffect(() => {
    if (!user) return;
    setGivenName(user.givenName);
    setFamilyName(user.familyName);
    setEmail(user.email);
  }, [user]);

  useEffect(() => {
    const first = vehicles.data?.[0];
    if (first && vehicleMode === 'new' && !registration) {
      setVehicleMode('existing');
      setVehicleId(first.id);
    }
  }, [registration, vehicleMode, vehicles.data]);

  function toggle(service: CatalogueService) {
    setStartsAt('');
    setSelected((current) =>
      current.includes(service.workshopServiceId)
        ? current.filter((id) => id !== service.workshopServiceId)
        : [...current, service.workshopServiceId],
    );
  }

  function back() {
    if (step === 0) navigate(-1);
    else setStep((current) => current - 1);
  }

  async function next() {
    setError(null);
    if (step === 0 && selected.length === 0) {
      setError('Choose at least one service.');
      return;
    }
    if (step === 1) {
      if (vehicleMode === 'existing' && !vehicleId) {
        setError('Choose a vehicle.');
        return;
      }
      if (vehicleMode === 'new' && registration.trim().length < 2) {
        setError('Enter the vehicle registration.');
        return;
      }
    }
    if (step === 2 && !startsAt) {
      setError('Choose a time.');
      return;
    }
    if (step < 3) {
      setStep((current) => current + 1);
      return;
    }
    setBusy(true);
    try {
      const existing = vehicles.data?.find(
        (vehicle) => vehicle.id === vehicleId,
      );
      const booking = await client.bookings.createOnline({
        workshopServiceIds: selected,
        startsAt,
        customer: { givenName, familyName, email, phone },
        vehicle:
          vehicleMode === 'existing' && existing
            ? {
                registrationNumber: existing.registrationNumber,
                ...(existing.make ? { make: existing.make } : {}),
                ...(existing.model ? { model: existing.model } : {}),
                ...(existing.colour ? { colour: existing.colour } : {}),
                ...(existing.year != null ? { year: existing.year } : {}),
              }
            : {
                registrationNumber: registration,
                ...(make ? { make } : {}),
                ...(model ? { model } : {}),
              },
        ...(createAccount && !user ? { password } : {}),
      });
      navigate(`/book/pay/${booking.publicReference}`);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'The booking could not be started.',
      );
    } finally {
      setBusy(false);
    }
  }

  const total = quote.data;
  const timezone = profile.data?.timezone ?? 'Europe/London';

  return (
    <FocusFrame
      title="Book a service"
      step={`${steps[step]} · ${step + 1} of ${steps.length}`}
      onBack={back}
      footer={
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">
              {total ? formatPence(total.totalGrossPence) : '—'}
            </p>
            <p className="text-xs text-ink-soft">
              {total
                ? `${formatDuration(total.durationMinutes)} · inc. VAT`
                : 'Choose a service'}
            </p>
          </div>
          <Button onClick={() => void next()} busy={busy}>
            {step === 3 ? 'Continue to payment' : 'Continue'}
          </Button>
        </div>
      }
    >
      <div className="mb-5 h-1 overflow-hidden rounded-full bg-paper-deep">
        <div
          className="h-full bg-brand"
          style={{ width: `${((step + 1) / steps.length) * 100}%` }}
        />
      </div>
      {error ? (
        <div className="mb-4">
          <Alert tone="danger">{error}</Alert>
        </div>
      ) : null}
      {step === 0 ? (
        <QueryGate state={catalogue}>
          {(categories) => (
            <div className="flex flex-col gap-5">
              {categories.map((category) => (
                <section key={category.id}>
                  <h2 className="mb-2 text-sm font-semibold text-ink-soft">
                    {category.name}
                  </h2>
                  <div className="flex flex-col gap-2">
                    {category.services.map((service) => {
                      const active = selected.includes(
                        service.workshopServiceId,
                      );
                      return (
                        <button
                          key={service.workshopServiceId}
                          type="button"
                          onClick={() => toggle(service)}
                          className={cx(
                            'flex min-h-11 items-center justify-between gap-3 rounded-xl border px-3 py-3 text-left',
                            active
                              ? 'border-brand bg-brand-soft'
                              : 'border-line bg-card',
                          )}
                          aria-pressed={active}
                        >
                          <span>
                            <span className="block font-medium">
                              {service.name}
                            </span>
                            <span className="block text-sm text-ink-soft">
                              {formatDuration(service.durationMinutes)}
                            </span>
                          </span>
                          <span className="font-semibold">
                            {formatPence(service.grossPricePence)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </QueryGate>
      ) : null}
      {step === 1 ? (
        <div className="flex flex-col gap-4">
          {(vehicles.data?.length ?? 0) > 0 ? (
            <div className="flex flex-col gap-2">
              {vehicles.data?.map((vehicle) => (
                <button
                  key={vehicle.id}
                  type="button"
                  className={cx(
                    'min-h-11 rounded-xl border px-3 py-3 text-left',
                    vehicleMode === 'existing' && vehicleId === vehicle.id
                      ? 'border-brand bg-brand-soft'
                      : 'border-line bg-card',
                  )}
                  onClick={() => {
                    setVehicleMode('existing');
                    setVehicleId(vehicle.id);
                  }}
                >
                  <span className="block font-medium">
                    {vehicle.registrationNumber}
                  </span>
                  <span className="block text-sm text-ink-soft">
                    {vehicle.label}
                  </span>
                </button>
              ))}
              <button
                type="button"
                className={cx(
                  'min-h-11 rounded-xl border px-3 py-3 text-left font-medium',
                  vehicleMode === 'new'
                    ? 'border-brand bg-brand-soft'
                    : 'border-line bg-card',
                )}
                onClick={() => setVehicleMode('new')}
              >
                Different vehicle
              </button>
            </div>
          ) : null}
          {vehicleMode === 'new' || (vehicles.data?.length ?? 0) === 0 ? (
            <Card className="flex flex-col gap-3 p-4">
              <TextField
                label="Registration"
                value={registration}
                onChange={(event) => setRegistration(event.target.value)}
                autoCapitalize="characters"
              />
              <TextField
                label="Make"
                value={make}
                onChange={(event) => setMake(event.target.value)}
                hint="Optional"
              />
              <TextField
                label="Model"
                value={model}
                onChange={(event) => setModel(event.target.value)}
                hint="Optional"
              />
            </Card>
          ) : null}
        </div>
      ) : null}
      {step === 2 ? (
        <div className="flex flex-col gap-4">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {dates.data?.map((item) => (
              <button
                key={item.date}
                type="button"
                disabled={item.state !== 'open'}
                onClick={() => {
                  setDate(item.date);
                  setStartsAt('');
                }}
                className={cx(
                  'min-h-16 min-w-16 shrink-0 rounded-xl border px-2 text-center text-xs disabled:opacity-40',
                  date === item.date
                    ? 'border-brand bg-brand text-white'
                    : 'border-line bg-card',
                )}
              >
                <span className="block font-medium">
                  {formatDisplayDate(item.date, timezone).split(' ')[0]}
                </span>
                <span className="block text-sm">{item.date.slice(8)}</span>
                <span className="block">
                  {item.state === 'open'
                    ? 'Open'
                    : item.state === 'full'
                      ? 'Full'
                      : 'Closed'}
                </span>
              </button>
            ))}
          </div>
          {date ? (
            <QueryGate state={slots} skeleton={<Skeleton className="h-24" />}>
              {(items) =>
                items.length === 0 ? (
                  <p className="text-sm text-ink-soft">
                    No times left on this day for the selected work.
                  </p>
                ) : (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {items.map((slot) => (
                      <button
                        key={slot.startsAt}
                        type="button"
                        onClick={() => setStartsAt(slot.startsAt)}
                        className={cx(
                          'min-h-11 rounded-lg border text-sm font-medium',
                          startsAt === slot.startsAt
                            ? 'border-brand bg-brand text-white'
                            : 'border-line bg-card',
                        )}
                      >
                        {formatTime(slot.startsAt, timezone)}
                      </button>
                    ))}
                  </div>
                )
              }
            </QueryGate>
          ) : (
            <p className="text-sm text-ink-soft">
              Choose a date to see available times.
            </p>
          )}
        </div>
      ) : null}
      {step === 3 ? (
        <Card className="flex flex-col gap-3 p-4">
          <TextField
            label="First name"
            value={givenName}
            onChange={(event) => setGivenName(event.target.value)}
            autoComplete="given-name"
          />
          <TextField
            label="Last name"
            value={familyName}
            onChange={(event) => setFamilyName(event.target.value)}
            autoComplete="family-name"
          />
          <TextField
            label="Email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            readOnly={Boolean(user)}
          />
          <TextField
            label="Mobile number"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            autoComplete="tel"
          />
          {!user ? (
            <>
              <Checkbox
                label="Create an account"
                hint="Optional. You can still book as a guest."
                checked={createAccount}
                onChange={(event) => setCreateAccount(event.target.checked)}
              />
              {createAccount ? (
                <TextField
                  label="Password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                />
              ) : null}
            </>
          ) : null}
          {total ? (
            <div className="border-t border-line pt-3 text-sm">
              {total.lines.map((line) => (
                <p
                  key={line.workshopServiceId}
                  className="flex justify-between gap-3 py-1"
                >
                  <span>{line.serviceName}</span>
                  <span>{formatPence(line.grossPence)}</span>
                </p>
              ))}
              <p className="flex justify-between gap-3 pt-2 font-semibold">
                <span>Total, including VAT</span>
                <span>{formatPence(total.totalGrossPence)}</span>
              </p>
            </div>
          ) : null}
        </Card>
      ) : null}
    </FocusFrame>
  );
}
