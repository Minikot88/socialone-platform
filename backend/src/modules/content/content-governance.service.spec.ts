import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../infrastructure/database/prisma.service.js';
import type { AuditService } from '../audit/audit.service.js';
import { ContentGovernanceService } from './content-governance.service.js';

const actorId = '00000000-0000-4000-8000-000000000001';
const documentId = '00000000-0000-4000-8000-000000000002';
const versionId = '00000000-0000-4000-8000-000000000003';

function service(overrides: Record<string, unknown> = {}) {
  const prisma = {
    contentSeoMetadata: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      ...((overrides.contentSeoMetadata as object | undefined) ?? {}),
    },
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
    expect(prisma.contentLegalDocumentVersions.findFirst).toHaveBeenCalledWith({
      where: { document_id: documentId, status: 'published', published_at: { not: null }, effective_at: { lte: expect.any(Date) } },
      select: { id: true },
    });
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

  it('looks up the newest effective published version for the requested locale only', async () => {
    const version = { id: versionId, title: 'Fixture refunds policy', body: 'Published policy' };
    const findFirst = vi.fn().mockResolvedValueOnce(version).mockResolvedValueOnce(null);
    const { subject } = service({ contentLegalDocumentVersions: { findFirst } });
    await expect(subject.publicLegal('refunds', { locale: 'th-TH' })).resolves.toBe(version);
    expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: {
        locale: 'th-TH', status: 'published', published_at: { not: null }, effective_at: { lte: expect.any(Date) },
        relatedDocumentId: { code: 'refunds', enabled: true },
      },
      orderBy: [{ effective_at: 'desc' }, { created_at: 'desc' }],
    }));
    await expect(subject.publicLegal('refunds', { locale: 'en-US' })).rejects.toBeInstanceOf(NotFoundException);
  });

  it('requires a dated draft and records publication with an audit event', async () => {
    const before = { id: versionId, version: '1', status: 'draft', effective_at: null };
    const effectiveAt = '2026-12-25T10:00:00.000Z';
    const findUnique = vi.fn().mockResolvedValue(before);
    const update = vi.fn().mockResolvedValue({ ...before, status: 'published', effective_at: new Date(effectiveAt) });
    const { subject, audit } = service({ contentLegalDocumentVersions: { findUnique, update } });
    await expect(subject.updateLegalVersion(versionId, { status: 'published' }, actorId)).rejects.toBeInstanceOf(BadRequestException);
    expect(update).not.toHaveBeenCalled();
    await expect(subject.updateLegalVersion(versionId, { status: 'published', effective_at: effectiveAt }, actorId))
      .resolves.toMatchObject({ status: 'published' });
    expect(update).toHaveBeenCalledExactlyOnceWith({
      where: { id: versionId },
      data: { status: 'published', effective_at: new Date(effectiveAt), published_at: expect.any(Date) },
    });
    expect(audit.record).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      actorUserId: actorId, actorType: 'user', action: 'content.legal_version.update', entityId: versionId, outcome: 'success',
    }));
  });
});

describe('ContentGovernanceService SEO publication', () => {
  it('serves only published public metadata and omits protected routes from the sitemap', async () => {
    const publicPage = { path: '/help', status: 'published', published_at: new Date() };
    const findUnique = vi.fn().mockResolvedValueOnce(publicPage).mockResolvedValueOnce({ ...publicPage, status: 'draft' });
    const findMany = vi.fn().mockResolvedValue([
      { path: '/help' }, { path: '/en/admin/support' }, { path: '/auth/login' }, { path: '/account/profile' },
    ]);
    const { subject } = service({ contentSeoMetadata: { findUnique, findMany } });
    await expect(subject.publicSeo({ path: '/en/admin/support' })).rejects.toBeInstanceOf(NotFoundException);
    expect(findUnique).not.toHaveBeenCalled();
    await expect(subject.publicSeo({ path: '/help' })).resolves.toEqual(publicPage);
    await expect(subject.publicSeo({ path: '/help' })).rejects.toBeInstanceOf(NotFoundException);
    await expect(subject.sitemap({ locale: 'th-TH' })).resolves.toEqual([{ path: '/help' }]);
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { locale: 'th-TH', status: 'published', include_in_sitemap: true, published_at: { not: null } },
    }));
  });

  it('allows sitemap-only edits after publication and clears sitemap state on archive', async () => {
    const before = { id: versionId, path: '/help', status: 'published', robots: 'index,follow', include_in_sitemap: false };
    const inSitemap = { ...before, include_in_sitemap: true };
    const findUnique = vi.fn().mockResolvedValueOnce(before).mockResolvedValueOnce(inSitemap);
    const update = vi.fn().mockResolvedValueOnce(inSitemap).mockResolvedValueOnce({ ...before, status: 'archived' });
    const { subject } = service({ contentSeoMetadata: { findUnique, update } });
    await expect(subject.updateSeo(versionId, { include_in_sitemap: true }, actorId)).resolves.toEqual(inSitemap);
    expect(update).toHaveBeenNthCalledWith(1, { where: { id: versionId }, data: { include_in_sitemap: true } });
    await expect(subject.updateSeo(versionId, { status: 'archived' }, actorId)).resolves.toMatchObject({ status: 'archived' });
    expect(update).toHaveBeenNthCalledWith(2, {
      where: { id: versionId }, data: { status: 'archived', published_at: null, include_in_sitemap: false },
    });
  });
});
