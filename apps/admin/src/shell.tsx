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

const desktopLinks = [
  { to: '/', label: 'Today', end: true },
  { to: '/bookings', label: 'Bookings', end: false },
  { to: '/calendar', label: 'Diary', end: false },
  { to: '/services', label: 'Services', end: false },
  { to: '/customers', label: 'Customers', end: false },
  { to: '/workshop', label: 'Workshop', end: false },
];

const mobileLinks = [
  { to: '/', label: 'Today', icon: LayoutDashboard, end: true },
  { to: '/bookings', label: 'Bookings', icon: ClipboardList, end: false },
  { to: '/calendar', label: 'Diary', icon: Calendar, end: false },
  { to: '/workshop', label: 'Workshop', icon: Wrench, end: false },
  { to: '/more', label: 'More', icon: MoreHorizontal, end: false },
];

export function AdminShell() {
  return (
    <div className="min-h-dvh bg-paper pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:pb-0">
      <aside className="hidden border-r border-line bg-card lg:flex lg:min-h-dvh lg:flex-col lg:px-3 lg:py-4">
        <BrandMark />
        <nav className="mt-6 flex flex-col gap-1" aria-label="Workshop">
          {desktopLinks.map((link) => (
            <ShellLink key={link.to} {...link} />
          ))}
        </nav>
        <div className="mt-auto">
          <DemoMenu />
        </div>
      </aside>
      <div>
        <header className="sticky top-0 z-20 flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-line bg-card/95 px-4 py-2 pt-[env(safe-area-inset-top)] backdrop-blur lg:hidden">
          <BrandMark />
          <DemoMenu />
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-5 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
      <nav
        className="fixed inset-x-0 bottom-0 z-20 max-w-full overflow-hidden border-t border-line bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
        aria-label="Workshop"
      >
        <ul className="grid grid-cols-[repeat(5,minmax(0,1fr))]">
          {mobileLinks.map((link) => (
            <li key={link.to} className="min-w-0">
              <NavLink
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  cx(
                    'flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-center text-[11px] font-medium',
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
