import { formatDuration, formatPence } from '@brs/shared-types';
import { Card, QueryGate, useSubscribedQuery } from '@brs/ui';
import { MapPin, Phone } from 'lucide-react';
import { useCallback } from 'react';
import { Link } from 'react-router';
import { useClient } from '../session.tsx';

export function HomePage() {
  const client = useClient();
  const workshopQuery = useCallback(
    () => client.workshops.getPrimary(),
    [client],
  );
  const catalogueQuery = useCallback(
    () => client.catalogue.listPublic(),
    [client],
  );
  const workshop = useSubscribedQuery(client.subscribe, workshopQuery);
  const catalogue = useSubscribedQuery(client.subscribe, catalogueQuery);
  const featured =
    catalogue.data?.flatMap((category) => category.services).slice(0, 4) ?? [];

  return (
    <div className="flex flex-col gap-8">
      <section className="grid items-center gap-6 md:grid-cols-[minmax(0,1.1fr)_minmax(16rem,0.9fr)]">
        <div>
          <p className="text-sm font-medium text-brand">Manchester workshop</p>
          <h1 className="mt-2 max-w-xl text-3xl font-semibold tracking-tight md:text-4xl">
            Book your car in for service
          </h1>
          <p className="mt-3 max-w-xl text-base text-ink-soft">
            Fixed prices for servicing and repairs, including VAT. Choose a time
            and pay to confirm the visit.
          </p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/book"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand px-4 text-sm font-medium text-white"
            >
              Book a service
            </Link>
            <Link
              to="/services"
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line bg-card px-4 text-sm font-medium"
            >
              View services
            </Link>
          </div>
        </div>
        <WorkshopMark />
      </section>

      <QueryGate state={workshop}>
        {(profile) => (
          <Card className="grid gap-4 p-4 sm:grid-cols-3">
            <p className="text-sm">
              <span className="block font-medium">{profile.todayLabel}</span>
              <span className="text-ink-soft">{profile.name}</span>
            </p>
            <p className="flex gap-2 text-sm text-ink-soft">
              <MapPin
                className="mt-0.5 size-4 shrink-0 text-brand"
                aria-hidden="true"
              />
              <span>
                {[
                  profile.addressLine1,
                  profile.addressLine2,
                  `${profile.city} ${profile.postcode}`,
                ]
                  .filter(
                    (part): part is string =>
                      part !== null && part.trim().length > 0,
                  )
                  .join(', ')}
              </span>
            </p>
            <p className="flex gap-2 text-sm text-ink-soft">
              <Phone
                className="mt-0.5 size-4 shrink-0 text-brand"
                aria-hidden="true"
              />
              <a
                className="text-ink underline"
                href={`tel:${profile.phone?.replace(/\s/g, '') ?? ''}`}
              >
                {profile.phone}
              </a>
            </p>
          </Card>
        )}
      </QueryGate>

      <section>
        <div className="mb-3 flex items-end justify-between gap-3">
          <h2 className="text-lg font-semibold">Popular services</h2>
          <Link to="/services" className="text-sm font-medium text-brand">
            All services
          </Link>
        </div>
        <QueryGate state={catalogue}>
          {() => (
            <div className="grid gap-3 sm:grid-cols-2">
              {featured.map((service) => (
                <Card
                  key={service.workshopServiceId}
                  className="flex flex-col gap-3 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-medium">{service.name}</h3>
                      <p className="mt-1 text-sm text-ink-soft">
                        {service.description}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-semibold">
                      {formatPence(service.grossPricePence)}
                    </p>
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-3">
                    <p className="text-sm text-ink-soft">
                      {formatDuration(service.durationMinutes)} · inc. VAT
                    </p>
                    <Link
                      to={`/book?service=${service.slug}`}
                      className="text-sm font-medium text-brand"
                    >
                      Book
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </QueryGate>
      </section>

      <section className="grid gap-3 md:grid-cols-3">
        {[
          ['1', 'Choose the work', 'Add one or more fixed-price services.'],
          [
            '2',
            'Pick a free time',
            'The workshop shows only times it can still take.',
          ],
          [
            '3',
            'Pay to confirm',
            'The visit is held, then confirmed when payment succeeds.',
          ],
        ].map(([step, title, copy]) => (
          <Card key={step} className="p-4">
            <p className="text-sm font-medium text-copper">Step {step}</p>
            <h2 className="mt-1 font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-ink-soft">{copy}</p>
          </Card>
        ))}
      </section>
      <p className="text-xs text-ink-soft">
        The BRS Connect wordmark is provisional until brand assets are approved.
      </p>
    </div>
  );
}

function WorkshopMark() {
  return (
    <svg
      viewBox="0 0 360 220"
      className="w-full rounded-xl border border-line bg-card"
      role="img"
      aria-label="Illustration of a car in a workshop bay"
    >
      <rect width="360" height="220" fill="#f7f4ee" />
      <rect x="28" y="36" width="304" height="148" rx="12" fill="#e7f0ea" />
      <path d="M48 150h264" stroke="#1c4a38" strokeWidth="2" />
      <path d="M78 150l18-38h150l28 38" fill="#1c4a38" />
      <path d="M118 112h92l14 22H104z" fill="#fffcf7" />
      <circle cx="118" cy="150" r="16" fill="#17211c" />
      <circle cx="230" cy="150" r="16" fill="#17211c" />
      <circle cx="118" cy="150" r="7" fill="#f3f0e8" />
      <circle cx="230" cy="150" r="7" fill="#f3f0e8" />
      <rect x="250" y="58" width="58" height="8" rx="4" fill="#8a4b2f" />
    </svg>
  );
}
