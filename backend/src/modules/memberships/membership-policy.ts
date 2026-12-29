export type ReferralAttribution = {
  inviterUserId: string;
  inviteeUserId: string;
  alreadyAttributed: boolean;
};

export function referralAttributionBlocker(input: ReferralAttribution): 'self_referral' | 'already_attributed' | undefined {
  if (input.inviterUserId === input.inviteeUserId) return 'self_referral';
  if (input.alreadyAttributed) return 'already_attributed';
  return undefined;
}

export function businessDate(at: Date, timeZone: string): Date {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(at);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return new Date(`${value.year}-${value.month}-${value.day}T00:00:00.000Z`);
}

export function programIsActive(
  program: { status: string; startsAt: Date | null; endsAt: Date | null },
  at: Date,
): boolean {
  return program.status === 'active'
    && (!program.startsAt || program.startsAt <= at)
    && (!program.endsAt || program.endsAt > at);
}

export function checkInPoints(input: { rewardEnabled: boolean; configuredPoints: bigint }): bigint {
  if (!input.rewardEnabled || input.configuredPoints <= 0n) return 0n;
  return input.configuredPoints;
}

export const MANUAL_BALANCE_POINTS_POLICY = 'manual_balance_points_v1';

export function configuredMinimumBalance(rule: unknown): bigint | undefined {
  if (!rule || typeof rule !== 'object' || Array.isArray(rule) || Object.keys(rule).length !== 2) return undefined;
  const { policy, minimum_points } = rule as Record<string, unknown>;
  if (policy !== MANUAL_BALANCE_POINTS_POLICY || typeof minimum_points !== 'string' || !/^(0|[1-9]\d{0,18})$/u.test(minimum_points)) return undefined;
  const minimum = BigInt(minimum_points);
  return minimum <= 9_223_372_036_854_775_807n ? minimum : undefined;
}
