import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { DigitalService } from './digital.service.js';

const id = '00000000-0000-4000-8000-000000000010';
const actor = '00000000-0000-4000-8000-000000000011';
const version = '2026-12-28T01:00:00.000001Z';
const nextVersion = '2026-12-28T01:00:00.000002Z';

function fixture() {
  let state = { id, code: 'fixture', name: 'Fixture', network: 'Fixture', status: 'inactive', terms_url: null, version };
  const audit = { record: vi.fn().mockResolvedValue(undefined) };
  const transactions: unknown[] = [];
  const prisma = { $transaction: async (run: (tx: unknown) => Promise<unknown>) => {
    const pending = { ...state };
    const tx = {
      $queryRaw: vi.fn(async () => [{ status: pending.status, version: pending.version }]),
      $executeRaw: vi.fn(async () => { pending.version = nextVersion; return 1; }),
      marketplaceAffiliatePrograms: { update: vi.fn(async ({ data }: { data: Partial<typeof pending> }) => {
        Object.assign(pending, data);
        return { ...pending };
      }) },
    };
    transactions.push(tx);
    const result = await run(tx);
    state = pending;
    return result;
  } };
  return { service: new DigitalService(prisma as never, {} as never, audit as never), audit, transactions, state: () => state };
}

describe('affiliate program status guard', () => {
  it('updates the exact version and audits in the same transaction', async () => {
    const f = fixture();
    await expect(f.service.updateAffiliateProgram(id, {
      status: 'active', expected_status: 'inactive', expected_version: version,
    }, actor)).resolves.toMatchObject({ id, status: 'active', version: nextVersion });
    expect(f.state()).toMatchObject({ status: 'active', version: nextVersion });
    expect(f.audit.record).toHaveBeenCalledWith(expect.objectContaining({
      changes: [{ fieldName: 'status', before: 'inactive', after: 'active', redactionClass: 'public' }],
    }), f.transactions[0]);
    await expect(f.service.updateAffiliateProgram(id, {
      status: 'suspended', expected_status: 'active', expected_version: version,
    }, actor)).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects unguarded, mixed and unchanged status requests', async () => {
    const f = fixture();
    for (const input of [
      { status: 'active' },
      { status: 'active', expected_status: 'inactive', expected_version: version, name: 'Other' },
      { status: 'inactive', expected_status: 'inactive', expected_version: version },
    ]) await expect(f.service.updateAffiliateProgram(id, input, actor)).rejects.toThrow();
    expect(f.transactions).toHaveLength(0);
  });

  it('rolls back on audit failure and preserves the prior version', async () => {
    const f = fixture();
    f.audit.record.mockRejectedValueOnce(new Error('audit failed'));
    await expect(f.service.updateAffiliateProgram(id, {
      status: 'active', expected_status: 'inactive', expected_version: version,
    }, actor)).rejects.toThrow('audit failed');
    expect(f.state()).toMatchObject({ status: 'inactive', version });
  });
});
