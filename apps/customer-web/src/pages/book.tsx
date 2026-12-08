import {
  formatDisplayDate,
  formatTime,
  type CatalogueService,
} from '@brs/api-client';
import { formatDuration, formatPence } from '@brs/shared-types';
import {
  Alert,
  Button,
  Checkbox,
  QueryGate,
  Skeleton,
  TextField,
  cx,
  useSubscribedQuery,
} from '@brs/ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { BookingSummary } from '../components/booking-summary.tsx';
import { ServiceBrowser } from '../components/service-browser.tsx';
import { formatAddress } from '../components/workshop.ts';
import { FocusFrame } from '../shell.tsx';
import { useClient, useSession } from '../session.tsx';

const steps = [
  {
    label: 'Services',
    title: 'Choose the work',
    description:
      'Add one or more services. You can change this before you pay.',
  },
  {
    label: 'Vehicle',
    title: 'Which car is coming in?',
    description: 'Use a saved vehicle, or add the registration for this visit.',
  },
  {
    label: 'Time',
    title: 'Pick a time',
    description:
      'These are the times the workshop can still take for this work.',
  },
  {
    label: 'Checkout',
    title: 'Check your visit',
    description:
      'Confirm the details, then continue to the demonstration payment.',
  },
] as const;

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
  const [year, setYear] = useState('');
  const [date, setDate] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [givenName, setGivenName] = useState(user?.givenName ?? '');
  const [familyName, setFamilyName] = useState(user?.familyName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState('');
  const [createAccount, setCreateAccount] = useState(false);
  const [password, setPassword] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const phoneSeeded = useRef(false);

  const catalogueQuery = useCallback(
    () => client.catalogue.listPublic(),
    [client],
  );
  const catalogue = useSubscribedQuery(client.subscribe, catalogueQuery);
  const services = useMemo(
    () => catalogue.data?.flatMap((item) => item.services) ?? [],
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
  const customerQuery = useCallback(
    () =>
      user?.customerId
        ? client.customers.get(user.customerId)
        : Promise.resolve(null),
    [client, user?.customerId],
  );
  const customer = useSubscribedQuery(client.subscribe, customerQuery);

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
    const phoneNumber = customer.data?.customer.phone;
    if (phoneSeeded.current || !phoneNumber) return;
    phoneSeeded.current = true;
    setPhone((current) => current || phoneNumber);
  }, [customer.data]);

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

  function parsedYear(): number | null | undefined {
    if (!year.trim()) return null;
    const value = Number(year);
    if (!Number.isInteger(value) || value < 1900 || value > 2100)
      return undefined;
    return value;
  }

  function back() {
    setError(null);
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
      if (vehicleMode === 'new' && parsedYear() === undefined) {
        setError('Enter a year from 1900 onwards, or leave it blank.');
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
      const yearValue = parsedYear();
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
                ...(yearValue != null ? { year: yearValue } : {}),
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
  const current = steps[step] ?? steps[0];
  const chosenVehicle = vehicles.data?.find(
    (vehicle) => vehicle.id === vehicleId,
  );
  const vehicleLabel =
    vehicleMode === 'existing'
      ? (chosenVehicle?.registrationNumber ?? '')
      : registration.trim().toUpperCase();
  const summaryDetails = [
    step >= 1 && vehicleLabel
      ? { label: 'Vehicle', value: vehicleLabel }
      : null,
    step >= 2 && startsAt
      ? {
          label: 'Appointment',
          value: `${formatDisplayDate(date, timezone)}, ${formatTime(startsAt, timezone)}`,
        }
      : null,
  ].filter((item): item is { label: string; value: string } => item !== null);

  const continueButton = (
    <Button onClick={() => void next()} busy={busy}>
      {step === 3 ? 'Continue to payment' : 'Continue'}
    </Button>
  );

  return (
    <FocusFrame
      title={current.title}
      description={current.description}
      progress={{ index: step + 1, count: steps.length, label: current.label }}
      onBack={back}
      summary={
        <BookingSummary
          quote={total}
          selectedCount={selected.length}
          details={summaryDetails}
          action={continueButton}
        />
      }
      mobileAction={
        <BookingSummary
          compact
          quote={total}
          selectedCount={selected.length}
          action={continueButton}
        />
      }
    >
      {error ? (
        <div className="mb-4">
          <Alert tone="danger">{error}</Alert>
        </div>
      ) : null}
      {step === 0 ? (
        <QueryGate state={catalogue}>
          {(categories) => (
            <ServiceBrowser
              categories={categories}
              query={query}
              category={category}
              onQuery={setQuery}
              onCategory={setCategory}
              selectedIds={selected}
              onToggle={toggle}
            />
          )}
        </QueryGate>
      ) : null}
      {step === 1 ? (
        <div className="flex max-w-lg flex-col gap-4">
          {(vehicles.data?.length ?? 0) > 0 ? (
            <div className="flex flex-col gap-2">
              {vehicles.data?.map((vehicle) => {
                const active =
                  vehicleMode === 'existing' && vehicleId === vehicle.id;
                return (
                  <button
                    key={vehicle.id}
                    type="button"
                    aria-pressed={active}
                    className={cx(
                      'min-h-11 rounded-lg border px-3 py-3 text-left',
                      active
                        ? 'border-brand bg-brand-soft'
                        : 'border-line bg-card',
                    )}
                    onClick={() => {
                      setVehicleMode('existing');
                      setVehicleId(vehicle.id);
                    }}
                  >
                    <span className="block font-semibold tracking-wide">
                      {vehicle.registrationNumber}
                    </span>
                    <span className="block text-sm text-ink-soft">
                      {vehicle.label}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                className={cx(
                  'min-h-11 rounded-lg border px-3 py-3 text-left font-medium',
                  vehicleMode === 'new'
                    ? 'border-brand bg-brand-soft'
                    : 'border-line bg-card',
                )}
                onClick={() => setVehicleMode('new')}
              >
                Add another vehicle
              </button>
            </div>
          ) : null}
          {vehicleMode === 'new' || (vehicles.data?.length ?? 0) === 0 ? (
            <div className="flex flex-col gap-3 rounded-lg border border-line bg-card p-4">
              <TextField
                label="Registration"
                value={registration}
                onChange={(event) => setRegistration(event.target.value)}
                autoCapitalize="characters"
                autoComplete="off"
                className="bg-[#f3c317] text-center text-lg font-semibold uppercase tracking-[0.18em] text-ink"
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
              <TextField
                label="Year"
                inputMode="numeric"
                value={year}
                onChange={(event) => setYear(event.target.value)}
                hint="Optional"
              />
            </div>
          ) : null}
        </div>
      ) : null}
      {step === 2 ? (
        <div className="flex min-w-0 flex-col gap-5">
          {total ? (
            <p className="text-sm text-ink-soft">
              This work needs {formatDuration(total.durationMinutes)}.
            </p>
          ) : null}
          <div className="flex max-w-full gap-2 overflow-x-auto pb-1">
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
                  'min-h-16 min-w-16 shrink-0 rounded-lg border px-2 text-center text-xs disabled:opacity-40',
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
                    No times left on this day for the selected work. Try another
                    date.
                  </p>
                ) : (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {items.map((slot) => {
                      const active = startsAt === slot.startsAt;
                      return (
                        <button
                          key={slot.startsAt}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setStartsAt(slot.startsAt)}
                          className={cx(
                            'min-h-11 rounded-lg border text-sm font-medium',
                            active
                              ? 'border-brand bg-brand text-white'
                              : 'border-line bg-card',
                          )}
                        >
                          {formatTime(slot.startsAt, timezone)}
                        </button>
                      );
                    })}
                  </div>
                )
              }
            </QueryGate>
          ) : (
            <p className="text-sm text-ink-soft">
              Choose a date to see available times.
            </p>
          )}
          {profile.data ? (
            <p className="text-sm text-ink-soft">
              {profile.data.name}. {formatAddress(profile.data)}.
            </p>
          ) : null}
        </div>
      ) : null}
      {step === 3 ? (
        <div className="flex max-w-lg flex-col gap-4">
          <ReviewBlock
            title="Services"
            onEdit={() => setStep(0)}
            lines={
              total?.lines.map((line) => ({
                label: line.serviceName,
                value: formatPence(line.grossPence),
              })) ?? []
            }
          />
          <ReviewBlock
            title="Vehicle"
            onEdit={() => setStep(1)}
            lines={[
              {
                label: 'Registration',
                value: vehicleLabel || 'Not chosen',
              },
            ]}
          />
          <ReviewBlock
            title="Appointment"
            onEdit={() => setStep(2)}
            lines={[
              {
                label: 'When',
                value: startsAt
                  ? `${formatDisplayDate(date, timezone)}, ${formatTime(startsAt, timezone)}`
                  : 'Not chosen',
              },
              {
                label: 'Workshop time',
                value: total
                  ? formatDuration(total.durationMinutes)
                  : 'Add a service',
              },
            ]}
          />
          {profile.data ? (
            <ReviewBlock
              title="Workshop"
              lines={[
                { label: 'Name', value: profile.data.name },
                { label: 'Address', value: formatAddress(profile.data) },
              ]}
            />
          ) : null}
          <div className="rounded-lg border border-line bg-card p-4">
            <h2 className="font-semibold">Your details</h2>
            <div className="mt-3 flex flex-col gap-3">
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
                hint="A UK number, such as 07123 456789."
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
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
            </div>
          </div>
          {total ? (
            <div className="rounded-lg border border-line bg-card p-4 text-sm lg:hidden">
              <p className="flex justify-between gap-3 font-semibold">
                <span>Total, including VAT</span>
                <span>{formatPence(total.totalGrossPence)}</span>
              </p>
            </div>
          ) : null}
        </div>
      ) : null}
    </FocusFrame>
  );
}

function ReviewBlock({
  title,
  lines,
  onEdit,
}: {
  title: string;
  lines: Array<{ label: string; value: string }>;
  onEdit?: () => void;
}) {
  return (
    <section className="rounded-lg border border-line bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">{title}</h2>
        {onEdit ? (
          <button
            type="button"
            className="min-h-11 px-1 text-sm font-medium text-brand"
            onClick={onEdit}
          >
            Edit
          </button>
        ) : null}
      </div>
      <dl className="mt-2 flex flex-col gap-2 text-sm">
        {lines.map((line) => (
          <div key={line.label} className="flex justify-between gap-3">
            <dt className="text-ink-soft">{line.label}</dt>
            <dd className="text-right font-medium">{line.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
