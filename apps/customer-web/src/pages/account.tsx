import { DEMO_ACCOUNTS } from '@brs/api-client';
import {
  Alert,
  Button,
  Card,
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
  const { user } = useSession();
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

  if (!user) {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Account</h1>
        <p className="text-sm text-ink-soft">
          Registration is optional. You can book as a guest without an account.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant={mode === 'sign-in' ? 'primary' : 'secondary'}
            onClick={() => setMode('sign-in')}
          >
            Sign in
          </Button>
          <Button
            variant={mode === 'register' ? 'primary' : 'secondary'}
            onClick={() => setMode('register')}
          >
            Register
          </Button>
        </div>
        <Card className="p-4">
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
            />
            <TextField
              label="Password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            {error ? <Alert tone="danger">{error}</Alert> : null}
            <Button type="submit" busy={busy}>
              {mode === 'sign-in' ? 'Sign in' : 'Create account'}
            </Button>
          </form>
        </Card>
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
    <div className="mx-auto flex max-w-md flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Account</h1>
      <Card className="flex flex-col gap-3 p-4">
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
      </Card>
      <Card className="flex flex-col gap-3 p-4">
        <h2 className="font-semibold">Vehicles</h2>
        {profile.data?.vehicles.map((vehicle) => (
          <p key={vehicle.id} className="text-sm">
            <span className="font-medium">{vehicle.registrationNumber}</span>
            <span className="block text-ink-soft">{vehicle.label}</span>
          </p>
        ))}
        <TextField
          label="Add a registration"
          value={registration}
          onChange={(event) => setRegistration(event.target.value)}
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
      </Card>
      <Button variant="ghost" onClick={() => void client.auth.signOut()}>
        Sign out
      </Button>
    </div>
  );
}
