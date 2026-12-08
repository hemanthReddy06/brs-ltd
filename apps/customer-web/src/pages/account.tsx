import { DEMO_ACCOUNTS } from '@brs/api-client';
import {
  Alert,
  Button,
  Skeleton,
  TextField,
  useSubscribedQuery,
  useToast,
} from '@brs/ui';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { useClient, useSession } from '../session.tsx';

export function AccountPage() {
  const client = useClient();
  const { user, ready, sessionEnded } = useSession();
  const { notify } = useToast();
  const [mode, setMode] = useState<'sign-in' | 'register'>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [givenName, setGivenName] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [phone, setPhone] = useState('');
  const [registration, setRegistration] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(
    () =>
      user?.customerId
        ? client.customers.get(user.customerId)
        : Promise.resolve(null),
    [client, user?.customerId],
  );
  const profile = useSubscribedQuery(client.subscribe, load);
  const details = profile.data?.customer;
  const seeded = useRef(false);
  useEffect(() => {
    if (!details || seeded.current) return;
    seeded.current = true;
    setGivenName(details.givenName);
    setFamilyName(details.familyName);
    setPhone(details.phone);
  }, [details]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === 'sign-in') await client.auth.signIn({ email, password });
      else
        await client.auth.register({
          givenName,
          familyName,
          email,
          phone,
          password,
        });
      notify({
        title: mode === 'sign-in' ? 'Signed in' : 'Account created',
        tone: 'success',
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'That did not work.');
    } finally {
      setBusy(false);
    }
  }

  if (!ready) {
    return (
      <div
        className="mx-auto flex max-w-md flex-col gap-3 px-4 py-6"
        aria-busy="true"
      >
        <span className="sr-only">Loading your account</span>
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-5 px-4 py-6 md:py-10">
        {sessionEnded ? (
          <Alert tone="warning">
            Your session ended. Sign in again to see your visits and vehicles.
          </Alert>
        ) : null}
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Account</h1>
          <p className="mt-2 text-sm text-ink-soft">
            Sign in to see your visits and vehicles. You can still book as a
            guest without an account.
          </p>
        </div>
        <div className="grid grid-cols-2 rounded-lg bg-paper-deep p-1">
          <button
            type="button"
            className={`min-h-11 rounded-md text-sm font-medium ${mode === 'sign-in' ? 'bg-card text-ink shadow-[var(--shadow-card)]' : 'text-ink-soft'}`}
            onClick={() => setMode('sign-in')}
          >
            Sign in
          </button>
          <button
            type="button"
            className={`min-h-11 rounded-md text-sm font-medium ${mode === 'register' ? 'bg-card text-ink shadow-[var(--shadow-card)]' : 'text-ink-soft'}`}
            onClick={() => setMode('register')}
          >
            Register
          </button>
        </div>
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => void submit(event)}
        >
          {mode === 'register' ? (
            <>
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
                label="Mobile number"
                hint="A UK number, such as 07123 456789."
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
              />
            </>
          ) : null}
          <TextField
            label="Email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
          />
          <TextField
            label="Password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete={
              mode === 'sign-in' ? 'current-password' : 'new-password'
            }
          />
          {error ? <Alert tone="danger">{error}</Alert> : null}
          <Button type="submit" busy={busy}>
            {mode === 'sign-in' ? 'Sign in' : 'Create account'}
          </Button>
        </form>
        <Button
          variant="secondary"
          onClick={() => {
            setMode('sign-in');
            setEmail(DEMO_ACCOUNTS.customer.email);
            setPassword(DEMO_ACCOUNTS.customer.password);
          }}
        >
          Use the sample customer
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-6 px-4 py-6 md:py-10">
      <div>
        <p className="text-sm text-ink-soft">Signed in</p>
        <h1 className="text-3xl font-semibold tracking-tight">
          {user.givenName}
        </h1>
      </div>
      <section className="flex flex-col gap-3 border-t border-line pt-4">
        <h2 className="text-sm font-semibold">Personal details</h2>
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
        <TextField label="Email" value={user.email} readOnly />
        <TextField
          label="Mobile number"
          hint="A UK number, such as 07123 456789."
          inputMode="tel"
          autoComplete="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
        />
        {error ? <Alert tone="danger">{error}</Alert> : null}
        <Button
          busy={busy}
          onClick={() => {
            setBusy(true);
            setError(null);
            void client.auth
              .updateProfile({
                givenName,
                familyName,
                email: user.email,
                phone,
              })
              .then(() => notify({ title: 'Details saved', tone: 'success' }))
              .catch((caught: unknown) =>
                setError(
                  caught instanceof Error ? caught.message : 'Could not save.',
                ),
              )
              .finally(() => setBusy(false));
          }}
        >
          Save details
        </Button>
      </section>
      <section className="flex flex-col gap-3 border-t border-line pt-4">
        <h2 className="text-sm font-semibold">Vehicles</h2>
        <ul className="flex flex-col">
          {profile.data?.vehicles.map((vehicle) => (
            <li key={vehicle.id} className="border-b border-line py-3 text-sm">
              <span className="block font-semibold tracking-wide">
                {vehicle.registrationNumber}
              </span>
              <span className="text-ink-soft">{vehicle.label}</span>
            </li>
          ))}
        </ul>
        <TextField
          label="Add a registration"
          value={registration}
          onChange={(event) => setRegistration(event.target.value)}
          autoCapitalize="characters"
          className="bg-[#f3c317] text-center font-semibold uppercase tracking-[0.14em]"
        />
        <Button
          variant="secondary"
          onClick={() => {
            if (!user.customerId) return;
            void client.vehicles
              .add(user.customerId, { registrationNumber: registration })
              .then(() => {
                setRegistration('');
                notify({ title: 'Vehicle added', tone: 'success' });
              })
              .catch((caught: unknown) =>
                notify({
                  title:
                    caught instanceof Error
                      ? caught.message
                      : 'Could not add the vehicle.',
                  tone: 'danger',
                }),
              );
          }}
        >
          Add vehicle
        </Button>
      </section>
      <button
        type="button"
        className="min-h-11 self-start text-sm font-medium text-danger"
        onClick={() => void client.auth.signOut()}
      >
        Sign out
      </button>
    </div>
  );
}
