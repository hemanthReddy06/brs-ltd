import type { CatalogueService } from '@brs/api-client';

/**
 * Illustrative demo copy only. It is not a contractual description of BRS
 * work and it is not used for price or availability. The workshop must
 * approve the real inclusions before this copy is treated as a promise.
 */
export type IllustrativeGuide = {
  includes: string[];
  excludes: string[];
};

const GUIDES: Record<string, IllustrativeGuide> = {
  'interim-service': {
    includes: [
      'Engine oil and oil filter',
      'Visual check of lights, tyres, wipers and fluid levels',
    ],
    excludes: ['Air, cabin and fuel filters', 'Spark plugs and brake fluid'],
  },
  'full-service': {
    includes: [
      'Everything in the illustrative interim list',
      'Air filter, and a cabin or fuel filter where one is fitted',
    ],
    excludes: ['Spark plugs', 'Brake fluid change'],
  },
  'major-service': {
    includes: [
      'Everything in the illustrative full-service list',
      'Spark plugs on a petrol engine, or the fuel filter on a diesel',
      'Brake fluid change',
    ],
    excludes: ['Timing belt', 'Repairs found during the inspection'],
  },
  'front-brake-pads': {
    includes: ['Front pads', 'A check of the discs and fluid level'],
    excludes: ['Discs', 'Rear brakes'],
  },
  'front-discs-and-pads': {
    includes: ['Front discs and pads', 'A check of the remaining brake parts'],
    excludes: ['Rear discs or pads'],
  },
  'rear-brake-pads': {
    includes: ['Rear pads', 'A check of the rear discs and fluid level'],
    excludes: ['Front brakes', 'Discs, unless they are no longer serviceable'],
  },
  'puncture-repair': {
    includes: ['Repair of one puncture when the tyre can be repaired safely'],
    excludes: ['A new tyre', 'Alignment'],
  },
  'wheel-alignment': {
    includes: ['Four-wheel alignment', 'A printout of the readings'],
    excludes: ['Tyres', 'Suspension repairs'],
  },
  'battery-replacement': {
    includes: ['Test, and a standard battery supplied and fitted'],
    excludes: ['Electrical diagnosis beyond the battery test'],
  },
  'diagnostic-scan': {
    includes: ['A fault-code scan', 'A short written summary'],
    excludes: ['The repair itself'],
  },
  'air-conditioning-regas': {
    includes: ['Recover the remaining gas and regas the system'],
    excludes: ['Leak repair', 'A new condenser or compressor'],
  },
  'mot-test': {
    includes: ['The statutory MOT test for a car or light van'],
    excludes: ['Repairs if the test finds a fault', 'A service'],
  },
};

export function illustrativeGuide(
  service: Pick<CatalogueService, 'slug'>,
): IllustrativeGuide | null {
  return GUIDES[service.slug] ?? null;
}

export const SERVICE_COMPARISON = [
  'interim-service',
  'full-service',
  'major-service',
] as const;

export function ServiceFacts({
  service,
}: {
  service: Pick<CatalogueService, 'slug' | 'description'>;
}) {
  const guide = illustrativeGuide(service);
  return (
    <div className="flex flex-col gap-3 text-sm">
      <p>
        {service.description ?? 'The workshop has not added a description.'}
      </p>
      {guide ? (
        <>
          <p className="rounded-lg bg-paper-deep px-3 py-2 text-ink-soft">
            The lists below are illustrative demo content. They are not a
            commitment by the workshop until the real job list is approved.
          </p>
          <div>
            <h3 className="font-semibold">Illustrative inclusions</h3>
            <ul className="mt-1 list-disc pl-5">
              {guide.includes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold">Illustrative exclusions</h3>
            <ul className="mt-1 list-disc pl-5">
              {guide.excludes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </>
      ) : null}
    </div>
  );
}

export function ServiceComparison({
  services,
}: {
  services: CatalogueService[];
}) {
  const rows = SERVICE_COMPARISON.map((slug) =>
    services.find((service) => service.slug === slug),
  ).filter((service): service is CatalogueService => service !== undefined);
  if (rows.length < 2) return null;
  return (
    <section className="scroll-mt-24 rounded-lg border border-line bg-card p-4">
      <h2 className="text-lg font-semibold">How the services differ</h2>
      <p className="mt-1 text-sm text-ink-soft">
        Illustrative demo comparison only. Prices stay the workshop prices shown
        on each service. This table is not a quote.
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {rows.map((service) => {
          const guide = illustrativeGuide(service);
          return (
            <article key={service.slug} className="rounded-lg bg-paper p-3">
              <h3 className="font-semibold">{service.name}</h3>
              <ul className="mt-2 list-disc pl-4 text-sm text-ink-soft">
                {guide?.includes.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </section>
  );
}
