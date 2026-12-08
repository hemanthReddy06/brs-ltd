import {
  BOOKING_STATUS_LABELS,
  bookingStatusTone,
  formatDuration,
  formatPence,
} from '@brs/shared-types';
import { QueryGate, StatusBadge, useSubscribedQuery } from '@brs/ui';
import { MapPin, Phone } from 'lucide-react';
import { useCallback } from 'react';
import { Link } from 'react-router';
import { AddressLines } from '../components/address-lines.tsx';
import { CarMark } from '../components/car-mark.tsx';
import { ServiceIcon } from '../components/service-icon.tsx';
import { useClient, useSession } from '../session.tsx';

const steps = [
  {
    title: 'Choose the work',
    copy: 'Add one or more fixed-price services. The total includes VAT.',
  },
  {
    title: 'Pick a free time',
    copy: 'Only times the workshop can still take are shown.',
  },
  {
    title: 'Pay to confirm',
    copy: 'The visit is held, then confirmed when the demonstration payment succeeds.',
  },
];

export function HomePage() {
  const client = useClient();
  const { user } = useSession();
  const workshopQuery = useCallback(
    () => client.workshops.getPrimary(),
    [client],
  );
  const catalogueQuery = useCallback(
    () => client.catalogue.listPublic(),
    [client],
  );
  const bookingsQuery = useCallback(() => client.bookings.listMine(), [client]);
  const workshop = useSubscribedQuery(client.subscribe, workshopQuery);
  const catalogue = useSubscribedQuery(client.subscribe, catalogueQuery);
  const bookings = useSubscribedQuery(client.subscribe, bookingsQuery);
  const featured =
    catalogue.data?.flatMap((category) => category.services).slice(0, 4) ?? [];
  const upcoming = (bookings.data ?? [])
    .filter(
      (booking) =>
        (booking.status === 'confirmed' ||
          booking.status === 'pending_payment') &&
        Date.parse(booking.startsAt) >= Date.now(),
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];

  return (
    <div>
      <section className="bg-brand text-white">
        <div className="grid items-center gap-8 px-4 py-10 md:grid-cols-[minmax(0,1.1fr)_minmax(16rem,0.9fr)] md:px-6 md:py-16">
          <div>
            <p className="text-sm font-medium text-white/80">
              Manchester workshop
            </p>
            <h1 className="mt-2 max-w-xl text-4xl font-semibold tracking-tight md:text-5xl">
              Book your car in. Know the price first.
            </h1>
            <p className="mt-4 max-w-md text-base leading-relaxed text-white/80">
              One Manchester workshop. Fixed prices that include VAT. Choose the
              work, pick a time the workshop can take, and pay to confirm the
              visit.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/book"
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-white px-4 text-sm font-medium text-brand"
              >
                Book a service
              </Link>
              <Link
                to="/services"
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white/40 px-4 text-sm font-medium text-white"
              >
                Browse services
              </Link>
            </div>
          </div>
          <figure className="mx-auto w-full max-w-md">
            <CarMark />
            <figcaption className="mt-2 text-xs text-white/80">
              Illustration for the demonstration. Not a photograph of the
              workshop.
            </figcaption>
          </figure>
        </div>
      </section>

      <div className="flex flex-col gap-12 px-4 py-10 md:px-6">
        {user && upcoming ? (
          <Link
            to={`/book/confirmation/${upcoming.publicReference}`}
            className="flex items-center justify-between gap-4 rounded-lg border border-line bg-card p-4 shadow-[var(--shadow-card)]"
          >
            <div>
              <p className="text-sm font-medium text-brand">Next visit</p>
              <p className="mt-1 font-semibold">{upcoming.scheduleLabel}</p>
              <p className="text-sm text-ink-soft">
                {upcoming.items.map((item) => item.serviceName).join(', ')}
              </p>
            </div>
            <StatusBadge
              tone={bookingStatusTone(upcoming.status)}
              label={BOOKING_STATUS_LABELS[upcoming.status]}
            />
          </Link>
        ) : null}

        <QueryGate state={catalogue}>
          {(categories) => (
            <section>
              <h2 className="text-xl font-semibold tracking-tight">
                What we can do
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {categories.map((category) => (
                  <Link
                    key={category.id}
                    to={`/services?category=${category.slug}`}
                    className="flex min-h-28 flex-col justify-between rounded-lg border border-line bg-card p-3 shadow-[var(--shadow-card)]"
                  >
                    <ServiceIcon categorySlug={category.slug} />
                    <span className="mt-3 text-sm font-semibold">
                      {category.name}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </QueryGate>

        <section>
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 className="text-xl font-semibold tracking-tight">
              Popular services
            </h2>
            <Link to="/services" className="text-sm font-medium text-brand">
              All services
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {featured.map((service) => (
              <article
                key={service.workshopServiceId}
                className="flex flex-col rounded-lg border border-line bg-card p-4 shadow-[var(--shadow-card)]"
              >
                <ServiceIcon
                  categorySlug={service.categorySlug}
                  serviceSlug={service.slug}
                />
                <h3 className="mt-3 font-semibold">{service.name}</h3>
                <p className="mt-1 line-clamp-2 flex-1 text-sm text-ink-soft">
                  {service.description}
                </p>
                <p className="mt-3 text-lg font-semibold">
                  {formatPence(service.grossPricePence)}
                </p>
                <p className="text-sm text-ink-soft">
                  {formatDuration(service.durationMinutes)} · inc. VAT
                </p>
                <Link
                  to={`/book?service=${service.slug}`}
                  className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-brand"
                >
                  Book this service
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold tracking-tight">How it works</h2>
          <ol className="mt-4 grid gap-6 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title}>
                <p className="text-sm font-semibold text-brand">{index + 1}</p>
                <h3 className="mt-1 font-semibold">{step.title}</h3>
                <p className="mt-1 text-sm text-ink-soft">{step.copy}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid gap-8 rounded-lg border border-line bg-card p-5 md:grid-cols-2 md:p-6">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              The price you see is the price you pay
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Customer prices include VAT. The amount is saved with the booking,
              so a later catalogue change does not alter a visit you have
              already made.
            </p>
          </div>
          <QueryGate state={workshop}>
            {(profile) => (
              <div className="flex flex-col gap-3 text-sm">
                <p className="font-semibold">{profile.name}</p>
                <p className="text-ink-soft">{profile.todayLabel}</p>
                <p className="flex gap-2 text-ink-soft">
                  <MapPin
                    className="mt-0.5 size-4 shrink-0 text-brand"
                    aria-hidden="true"
                  />
                  <AddressLines profile={profile} />
                </p>
                {profile.phone ? (
                  <p className="flex gap-2">
                    <Phone
                      className="mt-0.5 size-4 shrink-0 text-brand"
                      aria-hidden="true"
                    />
                    <a
                      className="underline"
                      href={`tel:${profile.phone.replace(/\s/g, '')}`}
                    >
                      {profile.phone}
                    </a>
                  </p>
                ) : null}
                <ul className="mt-1 grid grid-cols-1 gap-y-1 text-ink-soft sm:grid-cols-2 sm:gap-x-4">
                  {profile.hours.map((hour) => (
                    <li
                      key={hour.isoWeekday}
                      className="flex justify-between gap-3"
                    >
                      <span>{hour.label}</span>
                      <span>
                        {hour.isClosed || !hour.opensAt || !hour.closesAt
                          ? 'Closed'
                          : `${hour.opensAt.slice(0, 5)}–${hour.closesAt.slice(0, 5)}`}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </QueryGate>
        </section>
      </div>
    </div>
  );
}
