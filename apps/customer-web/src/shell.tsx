import { BrandMark, cx } from '@brs/ui';
import { CalendarClock, House, UserRound, Wrench } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { DemoMenu } from './demo-menu.tsx';

const links = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/services', label: 'Services', icon: Wrench, end: false },
  { to: '/bookings', label: 'Bookings', icon: CalendarClock, end: false },
  { to: '/account', label: 'Account', icon: UserRound, end: false },
];

export function CustomerShell() {
  const location = useLocation();
  const discovery =
    location.pathname === '/' || location.pathname.startsWith('/services');

  return (
    <div className="min-h-dvh pb-[calc(4.75rem+env(safe-area-inset-bottom))] md:pb-0">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-card focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-20 border-b border-line bg-card/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2 md:h-16 md:flex-nowrap md:px-6 md:py-0">
          <NavLink to="/" aria-label="BRS Connect home">
            <BrandMark />
          </NavLink>
          <nav
            className="hidden items-center gap-1 md:flex"
            aria-label="Primary"
          >
            {links
              .filter((link) => link.to !== '/')
              .map((link) => (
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
          </nav>
          <div className="flex items-center gap-1">
            <NavLink
              to="/book"
              className="inline-flex min-h-11 items-center rounded-lg bg-brand px-3 text-sm font-medium text-white md:px-4"
            >
              <span className="md:hidden">Book</span>
              <span className="hidden md:inline">Book a service</span>
            </NavLink>
            <DemoMenu />
          </div>
        </div>
      </header>
      <main id="content" className="mx-auto w-full max-w-6xl">
        <Outlet />
      </main>
      {discovery ? <SiteFooter /> : null}
      <nav
        className="fixed inset-x-0 bottom-0 z-20 max-w-full overflow-hidden border-t border-line bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
        aria-label="Primary"
      >
        <ul className="grid grid-cols-[repeat(4,minmax(0,1fr))]">
          {links.map((link) => (
            <li key={link.to} className="min-w-0">
              <NavLink
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  cx(
                    'flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 px-1 text-center text-[11px] font-medium',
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

function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-ink-soft md:px-6">
        <p className="font-medium text-ink">BRS Connect</p>
        <p>Car servicing and repairs in Manchester. Prices include VAT.</p>
        <p className="text-xs">
          The wordmark is provisional until brand assets are approved.
        </p>
      </div>
    </footer>
  );
}

export function FocusFrame({
  title,
  description,
  progress,
  onBack,
  children,
  summary,
  mobileAction,
  heading = true,
}: {
  title: string;
  description?: string;
  progress?: { index: number; count: number; label: string };
  onBack: () => void;
  children: ReactNode;
  summary?: ReactNode;
  mobileAction?: ReactNode;
  heading?: boolean;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, [progress?.index, title]);
  return (
    <div
      className={
        mobileAction
          ? 'min-h-dvh bg-paper pb-[calc(8.5rem+env(safe-area-inset-bottom))] lg:pb-10'
          : 'min-h-dvh bg-paper pb-10'
      }
    >
      <header className="sticky top-0 z-20 border-b border-line bg-card pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-2 md:px-4">
          <button
            type="button"
            className="min-h-11 min-w-11 rounded-lg px-3 text-sm font-medium"
            onClick={onBack}
          >
            Back
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{title}</p>
            {progress ? (
              <p className="text-xs text-ink-soft">
                Step {progress.index} of {progress.count} · {progress.label}
              </p>
            ) : null}
          </div>
        </div>
        {progress ? (
          <div
            className="mx-auto flex max-w-6xl gap-1 px-4 pb-3"
            aria-hidden="true"
          >
            {Array.from({ length: progress.count }, (_, index) => (
              <span
                key={index}
                className={cx(
                  'h-1 flex-1 rounded-full',
                  index < progress.index ? 'bg-brand' : 'bg-paper-deep',
                )}
              />
            ))}
          </div>
        ) : null}
      </header>
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:px-6">
        <div className="min-w-0">
          {heading ? (
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="text-2xl font-semibold tracking-tight outline-none"
            >
              {title}
            </h1>
          ) : (
            <h1 ref={headingRef} tabIndex={-1} className="sr-only">
              {title}
            </h1>
          )}
          {description ? (
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
              {description}
            </p>
          ) : null}
          <div className={heading || description ? 'mt-5' : undefined}>
            {children}
          </div>
        </div>
        {summary ? (
          <aside className="hidden lg:block">
            <div className="sticky top-24 rounded-lg border border-line bg-card p-4 shadow-[var(--shadow-card)]">
              {summary}
            </div>
          </aside>
        ) : null}
      </div>
      {mobileAction ? (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
          {mobileAction}
        </div>
      ) : null}
    </div>
  );
}
