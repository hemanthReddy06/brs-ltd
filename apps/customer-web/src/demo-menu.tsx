import { DEMO_ACCOUNTS } from '@brs/api-client';
import { Button, Dialog, useToast } from '@brs/ui';
import { useState } from 'react';
import { useClient } from './session.tsx';

export function DemoMenu() {
  const client = useClient();
  const { notify } = useToast();
  const [open, setOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const offOrigin =
    window.location.port !== '4000' && window.location.port !== '';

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
        description="Bookings, prices and workshop settings are stored in this browser only. They are not a shared multi-user database."
        onClose={() => setOpen(false)}
      >
        <div className="flex flex-col gap-4 text-sm">
          {offOrigin ? (
            <p className="rounded-lg bg-warning-soft px-3 py-3 text-warning">
              Open http://localhost:4000 so the customer and admin apps share
              one set of data.
            </p>
          ) : null}
          <p>
            Administrator: {DEMO_ACCOUNTS.administrator.email}
            <br />
            Password: {DEMO_ACCOUNTS.administrator.password}
          </p>
          <p>
            Sample customer: {DEMO_ACCOUNTS.customer.email}
            <br />
            Password: {DEMO_ACCOUNTS.customer.password}
          </p>
          <p>
            Demonstration card 4242 4242 4242 4242 succeeds. 4000 0000 0000 0002
            is declined. Card details are not stored.
          </p>
          <a className="font-medium text-brand underline" href="/admin/">
            Open the workshop admin
          </a>
          <Button
            variant="secondary"
            onClick={() => {
              setOpen(false);
              setConfirmReset(true);
            }}
          >
            Reset demo data
          </Button>
        </div>
      </Dialog>
      <Dialog
        open={confirmReset}
        title="Reset this browser?"
        description="This restores the sample Manchester workshop and removes bookings made in this demo."
        onClose={() => setConfirmReset(false)}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => setConfirmReset(false)}>
            Keep data
          </Button>
          <Button
            onClick={() => {
              void client.demo.reset().then(() => {
                setConfirmReset(false);
                notify({ title: 'Demo data restored', tone: 'success' });
              });
            }}
          >
            Reset demo
          </Button>
        </div>
      </Dialog>
    </>
  );
}
