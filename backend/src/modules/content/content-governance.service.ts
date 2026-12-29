import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { isPrivateStorefrontPath } from '@socialone/contracts';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';

const uuid = z.string().uuid();
const locale = z.string().trim().min(2).max(20).default('th-TH');
const page = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(20), locale: locale.optional(), q: z.string().trim().max(120).optional() }).strict();
const publicSeoQuery = z.object({ path: z.string().trim().min(1).max(500).startsWith('/'), locale }).strict();
const sitemapQuery = z.object({ locale }).strict();
const publicLegalQuery = z.object({ locale }).strict();
const ogSchema = z.object({ title: z.string().trim().max(200).optional(), description: z.string().trim().max(500).optional(), image: z.string().url().max(2048).optional(), type: z.enum(['website', 'article', 'product']).optional() }).strict().default({});
const seoFields = z.object({
  entity_type: z.string().trim().min(1).max(80).regex(/^[a-z][a-z0-9_]*$/u),
  entity_id: uuid,
  locale,
  path: z.string().trim().min(1).max(500).regex(/^\/(?!\/)[^?#]*$/u),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(500).nullable().optional(),
  canonical_url: z.string().url().startsWith('https://').max(2048).nullable().optional(),
  robots: z.enum(['index,follow', 'noindex,follow', 'noindex,nofollow']).default('index,follow'),
  open_graph: ogSchema,
  include_in_sitemap: z.boolean().default(false),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
});
const validateSeo = (value: { path?: string; status?: string; robots?: string; include_in_sitemap?: boolean }, context: z.RefinementCtx) => {
  const protectedPath = value.path && isPrivateStorefrontPath(value.path);
  if (value.status === 'published' && protectedPath) context.addIssue({ code: 'custom', path: ['path'], message: 'Protected paths cannot be published as SEO pages' });
  if (value.status === 'published' && value.robots?.startsWith('index') && protectedPath) context.addIssue({ code: 'custom', path: ['robots'], message: 'Protected paths must not be indexed' });
  if (value.include_in_sitemap && value.status && value.status !== 'published') context.addIssue({ code: 'custom', path: ['include_in_sitemap'], message: 'Only published pages may be included in the sitemap' });
};
const seoInput = seoFields.strict().superRefine(validateSeo);
const seoUpdate = seoFields.partial().strict().superRefine(validateSeo);
const legalCode = z.enum(['terms', 'privacy', 'refunds', 'service', 'affiliate']);
const legalDocumentInput = z.object({ code: legalCode, required: z.boolean().default(true), enabled: z.boolean().default(false) }).strict().refine((value) => !value.enabled, 'Create legal documents disabled; publish and review a version before enabling');
const legalDocumentUpdate = z.object({ required: z.boolean().optional(), enabled: z.boolean().optional() }).strict().refine((value) => Object.keys(value).length > 0, 'At least one field is required');
const legalVersionFields = z.object({ locale, version: z.string().trim().min(1).max(40), title: z.string().trim().min(1).max(240), body: z.string().trim().min(1).max(200000), status: z.enum(['draft', 'published', 'retired']).default('draft'), effective_at: z.string().datetime().nullable().optional() });
const legalVersionInput = legalVersionFields.strict().superRefine((value, context) => { if (value.status === 'published' && !value.effective_at) context.addIssue({ code: 'custom', path: ['effective_at'], message: 'Published legal content requires an effective date' }); });
const legalVersionUpdate = legalVersionFields.partial().strict().superRefine((value, context) => { if (value.status === 'published' && value.effective_at === null) context.addIssue({ code: 'custom', path: ['effective_at'], message: 'Published legal content requires an effective date' }); });
const sha256 = (body: string) => createHash('sha256').update(body, 'utf8').digest('hex');
const parseInput = <T extends z.ZodTypeAny>(schema: T, value: unknown): z.output<T> => {
  const result = schema.safeParse(value);
  if (!result.success) throw new BadRequestException(result.error.issues.map((issue) => issue.message).join('; '));
  return result.data;
};

@Injectable()
export class ContentGovernanceService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  async publicSeo(raw: unknown) {
    const query = parseInput(publicSeoQuery, raw);
    if (isPrivateStorefrontPath(query.path)) throw new NotFoundException('SEO metadata not found');
    const item = await this.prisma.contentSeoMetadata.findUnique({ where: { locale_path: { locale: query.locale, path: query.path } }, select: { id: true, entity_type: true, locale: true, path: true, title: true, description: true, canonical_url: true, robots: true, open_graph: true, include_in_sitemap: true, status: true, published_at: true, updated_at: true } });
    if (!item || item.status !== 'published' || !item.published_at) throw new NotFoundException('SEO metadata not found');
    return item;
  }

  async sitemap(raw: unknown) {
    const query = parseInput(sitemapQuery, raw);
    const items = await this.prisma.contentSeoMetadata.findMany({ where: { locale: query.locale, status: 'published', include_in_sitemap: true, published_at: { not: null } }, orderBy: { path: 'asc' }, select: { path: true, canonical_url: true, updated_at: true } });
    return items.filter((item) => !isPrivateStorefrontPath(item.path));
  }

  async adminSeo(raw: unknown) {
    const query = parseInput(page, raw);
    const where: Prisma.ContentSeoMetadataWhereInput = { ...(query.locale ? { locale: query.locale } : {}), ...(query.q ? { OR: [{ path: { contains: query.q, mode: 'insensitive' } }, { title: { contains: query.q, mode: 'insensitive' } }] } : {}) };
    const [total, data] = await this.prisma.$transaction([this.prisma.contentSeoMetadata.count({ where }), this.prisma.contentSeoMetadata.findMany({ where, orderBy: { updated_at: 'desc' }, skip: (query.page - 1) * query.pageSize, take: query.pageSize })]);
    return { data, page: query.page, pageSize: query.pageSize, total };
  }

  async createSeo(raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const input = parseInput(seoInput, raw);
    const created = await this.prisma.contentSeoMetadata.create({ data: { ...input, open_graph: input.open_graph as Prisma.InputJsonObject, ...(input.status === 'published' ? { published_at: new Date() } : {}) } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'content.seo.create', entitySchema: 'content', entityType: 'seo_metadata', entityId: created.id, outcome: 'success', requestId, correlationId });
    return created;
  }

  async updateSeo(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    parseInput(uuid, id); const input = parseInput(seoUpdate, raw); if (!Object.keys(input).length) throw new BadRequestException('At least one field is required');
    const before = await this.prisma.contentSeoMetadata.findUnique({ where: { id } }); if (!before) throw new NotFoundException('SEO metadata not found');
    const status = input.status ?? before.status;
    const includeInSitemap = input.include_in_sitemap ?? (status === 'published' && before.include_in_sitemap);
    const merged = { path: input.path ?? before.path, status, robots: input.robots ?? before.robots, include_in_sitemap: includeInSitemap };
    const result = z.object({ path: z.string(), status: z.string(), robots: z.string(), include_in_sitemap: z.boolean() }).superRefine(validateSeo).safeParse(merged);
    if (!result.success) throw new BadRequestException(result.error.issues.map((issue) => issue.message).join('; '));
    const updated = await this.prisma.contentSeoMetadata.update({ where: { id }, data: { ...input, ...(input.open_graph ? { open_graph: input.open_graph as Prisma.InputJsonObject } : {}), ...(input.status === 'published' && before.status !== 'published' ? { published_at: new Date() } : input.status && input.status !== 'published' ? { published_at: null, include_in_sitemap: false } : {}) } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'content.seo.update', entitySchema: 'content', entityType: 'seo_metadata', entityId: id, outcome: 'success', requestId, correlationId, changes: [{ fieldName: 'publication', before: { path: before.path, status: before.status, robots: before.robots }, after: { path: updated.path, status: updated.status, robots: updated.robots }, redactionClass: 'public' }] });
    return updated;
  }

  async publicLegal(rawCode: string, raw: unknown) {
    const code = parseInput(legalCode, rawCode); const query = parseInput(publicLegalQuery, raw); const now = new Date();
    const item = await this.prisma.contentLegalDocumentVersions.findFirst({ where: { locale: query.locale, status: 'published', published_at: { not: null }, effective_at: { lte: now }, relatedDocumentId: { code, enabled: true } }, orderBy: [{ effective_at: 'desc' }, { created_at: 'desc' }], select: { id: true, locale: true, version: true, title: true, body: true, effective_at: true, published_at: true, content_sha256: true, relatedDocumentId: { select: { code: true, required: true } } } });
    if (!item) throw new NotFoundException('Published legal content not found');
    return item;
  }

  adminLegal() {
    return this.prisma.contentLegalDocuments.findMany({ orderBy: { code: 'asc' }, include: { fromContentLegalDocumentVersionsDocumentId: { orderBy: { created_at: 'desc' } } } });
  }

  async createLegalDocument(raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const input = parseInput(legalDocumentInput, raw);
    const created = await this.prisma.contentLegalDocuments.create({ data: input });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'content.legal_document.create', entitySchema: 'content', entityType: 'legal_documents', entityId: created.id, outcome: 'success', requestId, correlationId });
    return created;
  }

  async updateLegalDocument(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    parseInput(uuid, id); const input = parseInput(legalDocumentUpdate, raw);
    const before = await this.prisma.contentLegalDocuments.findUnique({ where: { id } });
    if (!before) throw new NotFoundException('Legal document not found');
    if (input.enabled && !before.enabled) {
      const current = await this.prisma.contentLegalDocumentVersions.findFirst({ where: { document_id: id, status: 'published', published_at: { not: null }, effective_at: { lte: new Date() } }, select: { id: true } });
      if (!current) throw new BadRequestException('Publish an effective legal version before enabling this document');
    }
    const updated = await this.prisma.contentLegalDocuments.update({ where: { id }, data: input });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'content.legal_document.update', entitySchema: 'content', entityType: 'legal_documents', entityId: id, outcome: 'success', requestId, correlationId, changes: [{ fieldName: 'configuration', before: { required: before.required, enabled: before.enabled }, after: { required: updated.required, enabled: updated.enabled }, redactionClass: 'public' }] });
    return updated;
  }

  async createLegalVersion(documentId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    parseInput(uuid, documentId); const input = parseInput(legalVersionInput, raw);
    if (!await this.prisma.contentLegalDocuments.findUnique({ where: { id: documentId }, select: { id: true } })) throw new NotFoundException('Legal document not found');
    const created = await this.prisma.contentLegalDocumentVersions.create({ data: { ...input, document_id: documentId, effective_at: input.effective_at ? new Date(input.effective_at) : null, published_at: input.status === 'published' ? new Date() : null, content_sha256: sha256(input.body) } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'content.legal_version.create', entitySchema: 'content', entityType: 'legal_document_versions', entityId: created.id, outcome: 'success', requestId, correlationId });
    return created;
  }

  async updateLegalVersion(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    parseInput(uuid, id); const input = parseInput(legalVersionUpdate, raw); if (!Object.keys(input).length) throw new BadRequestException('At least one field is required');
    const before = await this.prisma.contentLegalDocumentVersions.findUnique({ where: { id } }); if (!before) throw new NotFoundException('Legal version not found');
    if (before.status !== 'draft' && (before.status === 'retired' || Object.keys(input).some((key) => key !== 'status') || input.status !== 'retired')) throw new BadRequestException('Only draft legal versions can be edited; published versions may only be retired');
    const effectiveAt = input.effective_at === undefined ? before.effective_at : input.effective_at ? new Date(input.effective_at) : null;
    if (input.status === 'published' && !effectiveAt) throw new BadRequestException('Published legal content requires an effective date');
    const updated = await this.prisma.contentLegalDocumentVersions.update({ where: { id }, data: { ...input, ...(input.effective_at !== undefined ? { effective_at: effectiveAt } : {}), ...(input.body ? { content_sha256: sha256(input.body) } : {}), ...(input.status === 'published' && before.status !== 'published' ? { published_at: new Date() } : input.status && input.status !== 'published' ? { published_at: null } : {}) } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'content.legal_version.update', entitySchema: 'content', entityType: 'legal_document_versions', entityId: id, outcome: 'success', requestId, correlationId, changes: [{ fieldName: 'publication', before: { version: before.version, status: before.status, effective_at: before.effective_at?.toISOString() ?? null }, after: { version: updated.version, status: updated.status, effective_at: updated.effective_at?.toISOString() ?? null }, redactionClass: 'public' }] });
    return updated;
  }
}
