import type { CatalogueCategory, CatalogueService } from '@brs/api-client';
import { formatDuration, formatPence } from '@brs/shared-types';
import { Dialog, EmptyState, SearchField, cx } from '@brs/ui';
import { useState } from 'react';
import { Link } from 'react-router';
import { ServiceFacts } from './service-guide.tsx';
import { ServiceIcon } from './service-icon.tsx';

export function ServiceBrowser({
  categories,
  query,
  category,
  onQuery,
  onCategory,
  selectedIds,
  onToggle,
}: {
  categories: CatalogueCategory[];
  query: string;
  category: string;
  onQuery: (value: string) => void;
  onCategory: (slug: string) => void;
  selectedIds?: string[];
  onToggle?: (service: CatalogueService) => void;
}) {
  const [about, setAbout] = useState<CatalogueService | null>(null);
  const needle = query.trim().toLowerCase();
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
    <div className="flex min-w-0 flex-col gap-4">
      <SearchField
        label="Search services"
        value={query}
        onChange={(event) => onQuery(event.target.value)}
      />
      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Service categories"
      >
        <CategoryChip
          active={category === 'all'}
          onClick={() => onCategory('all')}
        >
          All
        </CategoryChip>
        {categories.map((item) => (
          <CategoryChip
            key={item.id}
            active={category === item.slug}
            onClick={() => onCategory(item.slug)}
          >
            {item.name}
          </CategoryChip>
        ))}
      </div>
      {visible.length === 0 ? (
        <EmptyState
          title="No matching services"
          description="Try another name, or show every category."
        />
      ) : (
        <div className="flex flex-col gap-8">
          {visible.map((item) => (
            <section key={item.id}>
              <h2 className="mb-3 text-sm font-semibold text-ink">
                {item.name}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {item.services.map((service) => (
                  <ServiceCard
                    key={service.workshopServiceId}
                    service={service}
                    selected={
                      selectedIds?.includes(service.workshopServiceId) ?? false
                    }
                    onAbout={() => setAbout(service)}
                    {...(onToggle ? { onToggle: () => onToggle(service) } : {})}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
      <Dialog
        open={about !== null}
        title={about?.name ?? 'Service'}
        description="Workshop price, including VAT. Extra lists are illustrative."
        onClose={() => setAbout(null)}
      >
        {about ? (
          <div className="flex flex-col gap-3 text-sm">
            <ServiceFacts service={about} />
            <p className="text-ink-soft">
              {formatDuration(about.durationMinutes)} in the workshop.
            </p>
            <p className="flex justify-between gap-3 font-semibold">
              <span>Workshop price, including VAT</span>
              <span>{formatPence(about.grossPricePence)}</span>
            </p>
            <p className="flex justify-between gap-3 text-ink-soft">
              <span>Of which VAT</span>
              <span>{formatPence(about.vatPence)}</span>
            </p>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}

function ServiceCard({
  service,
  selected,
  onAbout,
  onToggle,
}: {
  service: CatalogueService;
  selected: boolean;
  onAbout: () => void;
  onToggle?: () => void;
}) {
  return (
    <article
      className={cx(
        'flex flex-col gap-3 rounded-lg border bg-card p-4 shadow-[var(--shadow-card)]',
        selected ? 'border-brand bg-brand-soft' : 'border-line',
      )}
    >
      <div className="flex items-start gap-3">
        <ServiceIcon
          categorySlug={service.categorySlug}
          serviceSlug={service.slug}
        />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold leading-snug">{service.name}</h3>
          <p className="mt-1 line-clamp-2 text-sm text-ink-soft">
            {service.description}
          </p>
        </div>
        <p className="shrink-0 text-base font-semibold">
          {formatPence(service.grossPricePence)}
        </p>
      </div>
      <p className="text-sm text-ink-soft">
        {formatDuration(service.durationMinutes)} · price includes VAT
      </p>
      <div className="mt-auto flex items-center gap-2">
        <button
          type="button"
          className="min-h-11 px-1 text-sm font-medium text-brand"
          onClick={onAbout}
        >
          What&apos;s included
        </button>
        <span className="flex-1" />
        {onToggle ? (
          <button
            type="button"
            onClick={onToggle}
            aria-pressed={selected}
            className={cx(
              'inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-medium',
              selected
                ? 'bg-brand text-white'
                : 'border border-line bg-card text-ink',
            )}
          >
            {selected ? 'Added' : 'Add'}
          </button>
        ) : (
          <div className="flex gap-2">
            <Link
              to={`/services/${service.slug}`}
              className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-ink-soft"
            >
              Details
            </Link>
            <Link
              to={`/book?service=${service.slug}`}
              className="inline-flex min-h-11 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white"
            >
              Book
            </Link>
          </div>
        )}
      </div>
    </article>
  );
}

function CategoryChip({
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
        'min-h-11 rounded-full px-4 text-sm font-medium',
        active ? 'bg-brand text-white' : 'border border-line bg-card text-ink',
      )}
    >
      {children}
    </button>
  );
}
