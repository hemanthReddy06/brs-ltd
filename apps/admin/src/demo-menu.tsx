import { DEMO_ACCOUNTS } from '@brs/api-client';
import { Button, Dialog, useToast } from '@brs/ui';
import { useState } from 'react';
import { useClient } from './session.tsx';

export function DemoMenu() {
  const client = useClient();
  const { notify } = useToast();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="min-h-11 rounded-lg px-3 text-sm font-medium text-brand"
        onClick={() => setOpen(true)}
      >
        Demo
      </button>
      <Dialog
        open={open}
        title="Browser demo"
        description="This admin and the customer app share data only while they are opened on the same address. The store is in this browser, not a multi-user database."
        onClose={() => setOpen(false)}
      >
        <div className="flex flex-col gap-3 text-sm">
          <p>
            Signed in as a sample administrator is{' '}
            {DEMO_ACCOUNTS.administrator.email}. Password{' '}
            {DEMO_ACCOUNTS.administrator.password}.
          </p>
          <a className="font-medium text-brand underline" href="/">
            Open the customer app
          </a>
          <Button
            variant="secondary"
            onClick={() => {
              void client.demo.reset().then(() => {
                setOpen(false);
                notify({ title: 'Demo data restored', tone: 'success' });
              });
            }}
          >
            Reset demo data
          </Button>
          <Button variant="ghost" onClick={() => void client.auth.signOut()}>
            Sign out
          </Button>
        </div>
      </Dialog>
    </>
  );
}
