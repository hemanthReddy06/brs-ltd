import { BrandMark, cx } from '@brs/ui';
import {
  Calendar,
  ClipboardList,
  LayoutDashboard,
  MoreHorizontal,
  Wrench,
} from 'lucide-react';
import { NavLink, Outlet } from 'react-router';
import { DemoMenu } from './demo-menu.tsx';

const links = [
  { to: '/', label: 'Today', icon: LayoutDashboard, end: true },
  { to: '/bookings', label: 'Bookings', icon: ClipboardList, end: false },
  { to: '/calendar', label: 'Calendar', icon: Calendar, end: false },
  { to: '/services', label: 'Services', icon: Wrench, end: false },
  { to: '/more', label: 'More', icon: MoreHorizontal, end: false },
];

export function AdminShell() {
  return (
    <div className="min-h-dvh bg-paper pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:pb-0">
      <aside className="hidden border-r border-line bg-card lg:flex lg:min-h-dvh lg:flex-col lg:px-3 lg:py-4">
        <BrandMark />
        <nav className="mt-6 flex flex-col gap-1" aria-label="Workshop">
          {links.slice(0, 4).map((link) => (
            <ShellLink key={link.to} {...link} />
          ))}
          <ShellLink to="/customers" label="Customers" end={false} />
          <ShellLink to="/workshop" label="Workshop" end={false} />
        </nav>
        <div className="mt-auto">
          <DemoMenu />
        </div>
      </aside>
      <div>
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-card/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur lg:hidden">
          <BrandMark />
          <DemoMenu />
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-5 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
      <nav
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
        aria-label="Workshop"
      >
        <ul className="grid grid-cols-5">
          {links.map((link) => (
            <li key={link.to}>
              <NavLink
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  cx(
                    'flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium',
                    isActive ? 'text-brand' : 'text-ink-soft',
                  )
                }
              >
                <link.icon className="size-5" aria-hidden="true" />
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

function ShellLink({
  to,
  label,
  end,
}: {
  to: string;
  label: string;
  end: boolean;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cx(
          'min-h-11 rounded-lg px-3 py-2 text-sm font-medium',
          isActive ? 'bg-brand-soft text-brand' : 'text-ink-soft',
        )
      }
    >
      {label}
    </NavLink>
  );
}
