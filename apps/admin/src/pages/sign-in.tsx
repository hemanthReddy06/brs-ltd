import { DEMO_ACCOUNTS } from '@brs/api-client';
import { Alert, BrandMark, Button, Card, TextField } from '@brs/ui';
import { useState, type FormEvent } from 'react';
import { useClient, useSession } from '../session.tsx';

export function SignInPage() {
  const client = useClient();
  const { sessionEnded } = useSession();
  const [email, setEmail] = useState<string>(DEMO_ACCOUNTS.administrator.email);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const user = await client.auth.signIn({ email, password });
      if (user.role !== 'administrator') {
        await client.auth.signOut();
        setError('This sign-in is for the workshop, not a customer account.');
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-4 py-8">
      <BrandMark />
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Workshop sign-in
        </h1>
        <p className="mt-1 text-sm text-ink-soft">
          Manage bookings, prices and the Manchester diary.
        </p>
      </div>
      {sessionEnded ? (
        <Alert tone="warning">
          Your session ended. Sign in again to open the diary.
        </Alert>
      ) : null}
      <Card className="p-4">
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => void submit(event)}
        >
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
            Sign in
          </Button>
        </form>
      </Card>
      <Button
        variant="secondary"
        onClick={() => {
          setEmail(DEMO_ACCOUNTS.administrator.email);
          setPassword(DEMO_ACCOUNTS.administrator.password);
        }}
      >
        Fill sample administrator
      </Button>
    </div>
  );
}
