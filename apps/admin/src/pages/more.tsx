import { Card } from '@brs/ui';
import { Link } from 'react-router';
import { useClient } from '../session.tsx';

const links = [
  {
    to: '/customers',
    title: 'Customers',
    copy: 'Contact details, vehicles and booking history.',
  },
  {
    to: '/workshop',
    title: 'Workshop',
    copy: 'Hours, capacity, closures and prices in force.',
  },
  {
    to: '/services',
    title: 'Services',
    copy: 'Names, durations and VAT-inclusive prices.',
  },
];

export function MorePage() {
  const client = useClient();
  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-2xl font-semibold tracking-tight">More</h1>
      {links.map((link) => (
        <Link key={link.to} to={link.to}>
          <Card className="p-4">
            <p className="font-medium">{link.title}</p>
            <p className="text-sm text-ink-soft">{link.copy}</p>
          </Card>
        </Link>
      ))}
      <a href="/" className="min-h-11 py-3 text-sm font-medium text-brand">
        Open the customer app
      </a>
      <button
        type="button"
        className="min-h-11 text-left text-sm font-medium"
        onClick={() => void client.auth.signOut()}
      >
        Sign out
      </button>
    </div>
  );
}
