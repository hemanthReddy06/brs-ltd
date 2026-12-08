import { formatDuration, formatPence } from '@brs/shared-types';
import { QueryGate, useSubscribedQuery } from '@brs/ui';
import { useCallback, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { ServiceBrowser } from '../components/service-browser.tsx';
import {
  SERVICE_COMPARISON,
  ServiceComparison,
  ServiceFacts,
} from '../components/service-guide.tsx';
import { ServiceIcon } from '../components/service-icon.tsx';
import { useClient } from '../session.tsx';

export function ServicesPage() {
  const client = useClient();
  const load = useCallback(() => client.catalogue.listPublic(), [client]);
  const catalogue = useSubscribedQuery(client.subscribe, load);
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const category = params.get('category') ?? 'all';

  return (
    <div className="flex flex-col gap-5 px-4 py-6 md:px-6 md:py-10">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight">Services</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Fixed workshop prices for Manchester. Every price includes VAT. The
          price does not change with the car.
        </p>
      </div>
      <QueryGate state={catalogue}>
        {(categories) => (
          <ServiceBrowser
            categories={categories}
            query={query}
            category={category}
            onQuery={setQuery}
            onCategory={(slug) => {
              if (slug === 'all') setParams({});
              else setParams({ category: slug });
            }}
          />
        )}
      </QueryGate>
      <QueryGate state={catalogue}>
        {(categories) => (
          <ServiceComparison
            services={categories.flatMap((category) => category.services)}
          />
        )}
      </QueryGate>
    </div>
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
  const catalogueLoad = useCallback(
    () => client.catalogue.listPublic(),
    [client],
  );
  const catalogue = useSubscribedQuery(client.subscribe, catalogueLoad);
  const compared = (SERVICE_COMPARISON as readonly string[]).includes(slug);
  return (
    <div className="flex flex-col gap-8 px-4 py-6 md:px-6 md:py-10">
      <QueryGate state={service}>
        {(item) => (
          <article className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div>
              <Link
                to={`/services?category=${item.categorySlug}`}
                className="text-sm font-medium text-brand"
              >
                {item.categoryName}
              </Link>
              <div className="mt-3 flex items-start gap-3">
                <ServiceIcon
                  categorySlug={item.categorySlug}
                  serviceSlug={item.slug}
                />
                <h1 className="text-3xl font-semibold tracking-tight">
                  {item.name}
                </h1>
              </div>
              <div className="mt-4 max-w-xl">
                <ServiceFacts service={item} />
              </div>
              <p className="mt-4 text-sm text-ink-soft">
                Workshop time {formatDuration(item.durationMinutes)}. VAT of{' '}
                {formatPence(item.vatPence)} is included in the workshop price.
              </p>
            </div>
            <aside className="rounded-lg border border-line bg-card p-4 shadow-[var(--shadow-card)]">
              <p className="text-sm text-ink-soft">
                Workshop price, including VAT
              </p>
              <p className="mt-1 text-3xl font-semibold">
                {formatPence(item.grossPricePence)}
              </p>
              <p className="mt-1 text-sm text-ink-soft">
                {formatDuration(item.durationMinutes)} in the workshop
              </p>
              <Link
                to={`/book?service=${item.slug}`}
                className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-brand px-4 text-sm font-medium text-white"
              >
                Book this service
              </Link>
            </aside>
          </article>
        )}
      </QueryGate>
      {compared ? (
        <QueryGate state={catalogue}>
          {(categories) => (
            <ServiceComparison
              services={categories.flatMap((category) => category.services)}
            />
          )}
        </QueryGate>
      ) : null}
    </div>
  );
}
