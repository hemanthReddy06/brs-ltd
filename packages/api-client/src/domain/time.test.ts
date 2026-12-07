import { describe, expect, it } from 'vitest';
import { splitGrossVat } from '@brs/shared-types';
import { formatTime, localDate, zonedLocalToUtc } from './time.ts';

describe('VAT split', () => {
  it('rounds half-up and keeps gross equal to net plus VAT', () => {
    const interim = splitGrossVat(14900, 2000);
    expect(interim.netPence + interim.vatPence).toBe(14900);
    expect(interim.netPence).toBe(12417);
    expect(interim.vatPence).toBe(2483);

    const mot = splitGrossVat(5485, 2000);
    expect(mot.netPence + mot.vatPence).toBe(5485);

    const zero = splitGrossVat(1000, 0);
    expect(zero.netPence).toBe(1000);
    expect(zero.vatPence).toBe(0);
  });
});

describe('workshop local time', () => {
  it('converts Greenwich Mean Time and British Summer Time', () => {
    const winter = zonedLocalToUtc('2026-12-07', '09:00', 'Europe/London');
    expect(winter?.toISOString()).toBe('2026-12-07T09:00:00.000Z');

    const summer = zonedLocalToUtc('2026-07-07', '09:00', 'Europe/London');
    expect(summer?.toISOString()).toBe('2026-07-07T08:00:00.000Z');
    expect(localDate(summer?.toISOString() ?? '', 'Europe/London')).toBe(
      '2026-07-07',
    );
    expect(formatTime(summer?.toISOString() ?? '', 'Europe/London')).toBe(
      '09:00',
    );
  });
});
