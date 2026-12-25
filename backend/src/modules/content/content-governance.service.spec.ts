import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { AuditService } from '../audit/audit.service.js';
import { ContentGovernanceService } from './content-governance.service.js';

const actorId = '00000000-0000-4000-8000-000000000001';
const documentId = '00000000-0000-4000-8000-000000000002';
const versionId = '00000000-0000-4000-8000-000000000003';

function service(overrides: Record<string, unknown> = {}) {
  const prisma = {
    contentLegalDocuments: {
      findUnique: vi.fn(),
      update: vi.fn(),
      create: vi.fn(),
      findMany: vi.fn(),
      ...((overrides.contentLegalDocuments as object | undefined) ?? {}),
    },
    contentLegalDocumentVersions: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      create: vi.fn(),
      ...((overrides.contentLegalDocumentVersions as object | undefined) ?? {}),
    },
  } as unknown as PrismaService;
  const audit = { record: vi.fn().mockResolvedValue(undefined) } as unknown as AuditService;
  return { subject: new ContentGovernanceService(prisma, audit), prisma, audit };
}

describe('ContentGovernanceService legal content safeguards', () => {
  it('does not create an enabled legal document before an effective version exists', async () => {
    const { subject } = service();

    await expect(subject.createLegalDocument({ code: 'terms', enabled: true }, actorId)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('requires an effective published version before enabling a public legal route', async () => {
    const { subject, prisma } = service({
      contentLegalDocuments: { findUnique: vi.fn().mockResolvedValue({ id: documentId, required: true, enabled: false }), update: vi.fn() },
      contentLegalDocumentVersions: { findFirst: vi.fn().mockResolvedValue(null) },
    });

    await expect(subject.updateLegalDocument(documentId, { enabled: true }, actorId)).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.contentLegalDocuments.update).not.toHaveBeenCalled();
  });

  it('keeps published legal content immutable and only permits retiring it', async () => {
    const { subject, prisma } = service({
      contentLegalDocumentVersions: {
        findUnique: vi.fn().mockResolvedValue({ id: versionId, status: 'published', effective_at: new Date('2026-12-20T00:00:00Z') }),
        update: vi.fn().mockResolvedValue({ id: versionId, status: 'retired' }),
      },
    });

    await expect(subject.updateLegalVersion(versionId, { body: 'changed terms' }, actorId)).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.contentLegalDocumentVersions.update).not.toHaveBeenCalled();

    await subject.updateLegalVersion(versionId, { status: 'retired' }, actorId);
    expect(prisma.contentLegalDocumentVersions.update).toHaveBeenCalledOnce();
  });
});
