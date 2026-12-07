import { formatDuration, formatPence } from '@brs/shared-types';
import { Card, QueryGate, SearchField, cx, useSubscribedQuery } from '@brs/ui';
import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useClient } from '../session.tsx';

export function ServicesPage() {
  const client = useClient();
  const load = useCallback(() => client.catalogue.listPublic(), [client]);
  const catalogue = useSubscribedQuery(client.subscribe, load);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const needle = query.trim().toLowerCase();

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Services</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Prices include VAT. Duration is the workshop time for that job.
        </p>
      </div>
      <SearchField
        label="Search services"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <QueryGate state={catalogue}>
        {(categories) => {
          const visible = categories
            .filter((item) => category === 'all' || item.slug === category)
            .map((item) => ({
              ...item,
              services: item.services.filter((service) =>
                `${service.name} ${service.description ?? ''}`
                  .toLowerCase()
                  .includes(needle),
              ),
            }))
            .filter((item) => item.services.length > 0);
          return (
            <>
              <div className="flex gap-2 overflow-x-auto pb-1">
                <FilterChip
                  active={category === 'all'}
                  onClick={() => setCategory('all')}
                >
                  All
                </FilterChip>
                {categories.map((item) => (
                  <FilterChip
                    key={item.id}
                    active={category === item.slug}
                    onClick={() => setCategory(item.slug)}
                  >
                    {item.name}
                  </FilterChip>
                ))}
              </div>
              {visible.length === 0 ? (
                <p className="text-sm text-ink-soft">
                  No services match that search.
                </p>
              ) : (
                <div className="flex flex-col gap-6">
                  {visible.map((item) => (
                    <section key={item.id}>
                      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-soft">
                        {item.name}
                      </h2>
                      <div className="grid gap-3">
                        {item.services.map((service) => (
                          <Card key={service.workshopServiceId} className="p-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <h3 className="font-medium">{service.name}</h3>
                                <p className="mt-1 text-sm text-ink-soft">
                                  {service.description}
                                </p>
                                <p className="mt-2 text-sm text-ink-soft">
                                  {formatDuration(service.durationMinutes)}
                                </p>
                              </div>
                              <p className="shrink-0 font-semibold">
                                {formatPence(service.grossPricePence)}
                              </p>
                            </div>
                            <div className="mt-3 flex gap-3">
                              <Link
                                to={`/services/${service.slug}`}
                                className="inline-flex min-h-11 items-center text-sm font-medium text-brand"
                              >
                                Details
                              </Link>
                              <Link
                                to={`/book?service=${service.slug}`}
                                className="inline-flex min-h-11 items-center text-sm font-medium text-ink"
                              >
                                Book
                              </Link>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              )}
            </>
          );
        }}
      </QueryGate>
    </div>
  );
}

function FilterChip({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'min-h-11 shrink-0 rounded-full px-4 text-sm font-medium',
        active ? 'bg-brand text-white' : 'bg-card text-ink border border-line',
      )}
    >
      {children}
    </button>
  );
}

export function ServiceDetailPage() {
  const client = useClient();
  const { slug = '' } = useParams();
  const load = useCallback(
    () => client.catalogue.getBySlug(slug),
    [client, slug],
  );
  const service = useSubscribedQuery(client.subscribe, load);
  return (
    <QueryGate state={service}>
      {(item) => (
        <article className="mx-auto flex max-w-2xl flex-col gap-4">
          <p className="text-sm font-medium text-brand">{item.categoryName}</p>
          <h1 className="text-2xl font-semibold tracking-tight">{item.name}</h1>
          <p className="text-sm text-ink-soft">{item.description}</p>
          <Card className="grid grid-cols-2 gap-3 p-4">
            <p>
              <span className="block text-sm text-ink-soft">
                Price, including VAT
              </span>
              <span className="text-lg font-semibold">
                {formatPence(item.grossPricePence)}
              </span>
            </p>
            <p>
              <span className="block text-sm text-ink-soft">Workshop time</span>
              <span className="text-lg font-semibold">
                {formatDuration(item.durationMinutes)}
              </span>
            </p>
          </Card>
          <p className="text-sm text-ink-soft">
            VAT {formatPence(item.vatPence)} is included in the price. The net
            amount is {formatPence(item.netPence)}.
          </p>
          <Link
            to={`/book?service=${item.slug}`}
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand px-4 text-sm font-medium text-white"
          >
            Book this service
          </Link>
        </article>
      )}
    </QueryGate>
  );
}
