import type { Quote } from '@brs/api-client';
import { formatDuration, formatPence } from '@brs/shared-types';
import type { ReactNode } from 'react';

export function BookingSummary({
  quote,
  selectedCount,
  details,
  action,
  compact = false,
}: {
  quote: Quote | null;
  selectedCount: number;
  details?: Array<{ label: string; value: string }>;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div
      className={compact ? 'flex items-center gap-3' : 'flex flex-col gap-4'}
    >
      <div className={compact ? 'min-w-0 flex-1' : 'flex flex-col gap-3'}>
        {compact ? (
          <>
            <p className="text-sm font-semibold">
              {quote ? formatPence(quote.totalGrossPence) : 'Add a service'}
            </p>
            <p className="truncate text-xs text-ink-soft">
              {selectedCount === 0
                ? 'Nothing selected'
                : `${selectedCount} ${selectedCount === 1 ? 'service' : 'services'}`}
              {quote ? ` · ${formatDuration(quote.durationMinutes)}` : ''}
              {quote ? ' · inc. VAT' : ''}
            </p>
          </>
        ) : (
          <>
            <div>
              <h2 className="text-base font-semibold">Your visit</h2>
              <p className="mt-1 text-sm text-ink-soft">
                {selectedCount === 0
                  ? 'Add a service to see the price and time.'
                  : `${selectedCount} ${selectedCount === 1 ? 'service' : 'services'} selected`}
              </p>
            </div>
            {quote ? (
              <ul className="flex flex-col gap-2 text-sm">
                {quote.lines.map((line) => (
                  <li
                    key={line.workshopServiceId}
                    className="flex justify-between gap-3"
                  >
                    <span>{line.serviceName}</span>
                    <span className="shrink-0 font-medium">
                      {formatPence(line.grossPence)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
            {details?.map((item) => (
              <p key={item.label} className="text-sm">
                <span className="block text-ink-soft">{item.label}</span>
                <span className="font-medium">{item.value}</span>
              </p>
            ))}
            {quote ? (
              <div className="border-t border-line pt-3 text-sm">
                <p className="flex justify-between gap-3">
                  <span className="text-ink-soft">Workshop time</span>
                  <span>{formatDuration(quote.durationMinutes)}</span>
                </p>
                <p className="mt-2 flex justify-between gap-3 text-base font-semibold">
                  <span>Total, including VAT</span>
                  <span>{formatPence(quote.totalGrossPence)}</span>
                </p>
              </div>
            ) : null}
          </>
        )}
      </div>
      {action}
    </div>
  );
}
