import { describe, expect, it } from 'vitest';
import { calculateCatalogSchedule, catalogSyncClaimable, catalogSyncPolicy } from './provider-catalog-scheduler.js';

const now = new Date('2026-12-29T07:00:00Z');

describe('provider catalog scheduler', () => {
  it('coalesces related data into a single supported catalog operation', () => {
    expect(catalogSyncPolicy('rexzy')).toMatchObject({ interval_seconds: 43_200, data_types: expect.arrayContaining(['packages', 'costs']) });
    expect(catalogSyncPolicy('ads4u')).toMatchObject({ interval_seconds: 43_200, data_types: expect.arrayContaining(['services', 'categories']) });
    expect(catalogSyncPolicy('byshop')).toBeNull();
  });

  it('completes manual jobs with no automatic retry when recurring sync is off', () => {
    expect(calculateCatalogSchedule(now, false, 43_200)).toBeNull();
    expect(calculateCatalogSchedule(now, true, 43_200)?.toISOString()).toBe('2026-12-29T19:00:00.000Z');
  });

  it('only claims due jobs and leaves an active lease with its worker', () => {
    expect(catalogSyncClaimable(now, null, null)).toBe(false);
    expect(catalogSyncClaimable(now, new Date(+now + 1), null)).toBe(false);
    expect(catalogSyncClaimable(now, now, new Date(+now + 1))).toBe(false);
    expect(catalogSyncClaimable(now, now, new Date(+now - 1))).toBe(true);
    expect(catalogSyncClaimable(now, now, null)).toBe(true);
  });
});
