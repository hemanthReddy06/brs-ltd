import { cx } from '@brs/ui';
import {
  Battery,
  ClipboardCheck,
  CircleDot,
  Disc,
  MoveHorizontal,
  ScanLine,
  Snowflake,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react';

const byCategory: Record<string, LucideIcon> = {
  servicing: Wrench,
  brakes: Disc,
  tyres: CircleDot,
  electrics: Zap,
  'air-conditioning': Snowflake,
  testing: ClipboardCheck,
};

const byService: Record<string, LucideIcon> = {
  'battery-replacement': Battery,
  'diagnostic-scan': ScanLine,
  'wheel-alignment': MoveHorizontal,
  'puncture-repair': CircleDot,
};

export function ServiceIcon({
  categorySlug,
  serviceSlug,
  className,
}: {
  categorySlug: string;
  serviceSlug?: string;
  className?: string;
}) {
  const Icon =
    (serviceSlug ? byService[serviceSlug] : undefined) ??
    byCategory[categorySlug] ??
    Wrench;
  return (
    <span
      className={cx(
        'inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand',
        className,
      )}
    >
      <Icon className="size-5" aria-hidden="true" />
    </span>
  );
}
