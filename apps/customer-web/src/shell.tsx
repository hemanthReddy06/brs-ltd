import { BrandMark, cx } from '@brs/ui';
import { CalendarClock, House, UserRound, Wrench } from 'lucide-react';
import type { ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router';
import { DemoMenu } from './demo-menu.tsx';

const links = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/services', label: 'Services', icon: Wrench, end: false },
  { to: '/bookings', label: 'Bookings', icon: CalendarClock, end: false },
  { to: '/account', label: 'Account', icon: UserRound, end: false },
];

export function CustomerShell() {
  return (
    <div className="min-h-dvh pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-8">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-card focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-20 border-b border-line bg-card/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
          <NavLink to="/" aria-label="BRS Connect home">
            <BrandMark />
          </NavLink>
          <nav
            className="hidden items-center gap-1 md:flex"
            aria-label="Primary"
          >
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  cx(
                    'min-h-11 rounded-lg px-3 py-2 text-sm font-medium',
                    isActive ? 'bg-brand-soft text-brand' : 'text-ink-soft',
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
            <NavLink
              to="/book"
              className="ml-2 inline-flex min-h-11 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white"
            >
              Book
            </NavLink>
          </nav>
          <DemoMenu />
        </div>
      </header>
      <main
        id="content"
        className="mx-auto w-full max-w-6xl px-4 py-5 md:px-6 md:py-8"
      >
        <Outlet />
      </main>
      <nav
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
        aria-label="Primary"
      >
        <ul className="grid grid-cols-4">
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

export function FocusFrame({
  title,
  step,
  onBack,
  children,
  footer,
}: {
  title: string;
  step?: string;
  onBack: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-paper pb-[calc(8rem+env(safe-area-inset-bottom))] md:pb-10">
      <header className="sticky top-0 z-20 border-b border-line bg-card pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-2 px-2">
          <button
            type="button"
            className="min-h-11 min-w-11 rounded-lg px-3 text-sm font-medium"
            onClick={onBack}
          >
            Back
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{title}</p>
            {step ? <p className="text-xs text-ink-soft">{step}</p> : null}
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-3xl px-4 py-5">{children}</div>
      {footer ? (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:static md:mx-auto md:max-w-3xl md:border-0 md:bg-transparent md:px-4">
          {footer}
        </div>
      ) : null}
    </div>
  );
}
