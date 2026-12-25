import { describe, expect, it } from 'vitest';
import { businessDate, checkInPoints, programIsActive, referralAttributionBlocker } from './membership-policy.js';

describe('membership policy', () => {
  it('blocks self referral and duplicate attribution', () => {
    expect(referralAttributionBlocker({ inviterUserId: 'same', inviteeUserId: 'same', alreadyAttributed: false })).toBe('self_referral');
    expect(referralAttributionBlocker({ inviterUserId: 'a', inviteeUserId: 'b', alreadyAttributed: true })).toBe('already_attributed');
    expect(referralAttributionBlocker({ inviterUserId: 'a', inviteeUserId: 'b', alreadyAttributed: false })).toBeUndefined();
  });

  it('uses the configured business timezone for the unique check-in date', () => {
    expect(businessDate(new Date('2026-01-01T00:30:00.000Z'), 'Asia/Bangkok').toISOString()).toBe('2026-01-01T00:00:00.000Z');
    expect(businessDate(new Date('2026-01-01T00:30:00.000Z'), 'America/Los_Angeles').toISOString()).toBe('2025-12-31T00:00:00.000Z');
  });

  it('honours active windows and keeps rewards disabled by default', () => {
    const at = new Date('2026-01-02T00:00:00.000Z');
    expect(programIsActive({ status: 'active', startsAt: new Date('2026-01-01T00:00:00.000Z'), endsAt: null }, at)).toBe(true);
    expect(programIsActive({ status: 'inactive', startsAt: null, endsAt: null }, at)).toBe(false);
    expect(checkInPoints({ rewardEnabled: false, configuredPoints: 100n })).toBe(0n);
    expect(checkInPoints({ rewardEnabled: true, configuredPoints: 100n })).toBe(100n);
  });
});
