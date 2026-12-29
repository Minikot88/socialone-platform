import { projectPublicActivity } from './public-activity-assets.js';
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { promotionEvaluationRequestSchema } from '@socialone/contracts';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { promotionEligibilityFailure } from './content-eligibility.js';
import { calculatePromotionDiscount, isPercentageWithinLimit, isSafeContentLink } from './content-validation.js';

const uuid = z.string().uuid();
const featuredQuery = z.union([z.boolean(), z.enum(['true', 'false']).transform((value) => value === 'true')]).optional();
const pageSchema = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(20), q: z.string().trim().max(120).optional(), type: z.enum(['news', 'article', 'event', 'skin', 'guide', 'announcement']).optional(), category: z.string().trim().max(80).optional(), market_id: uuid.optional(), placement: z.enum(['home_hero', 'home_banner', 'market_banner', 'game_detail_banner', 'event_banner']).optional(), target_type: z.enum(['market', 'product', 'game']).optional(), target_id: uuid.optional(), featured: featuredQuery, sort: z.enum(['newest', 'oldest', 'start_date', 'display_order']).default('newest') }).strict().superRefine((q, ctx) => { if (q.target_id && !q.target_type) ctx.addIssue({ code: 'custom', path: ['target_type'], message: 'Target type is required with target id' }); });
const safeMetadata = z.record(z.string().regex(/^[a-z][a-z0-9_-]{0,63}$/u).refine((key) => !/(password|token|secret|credential|authorization|cookie|email|phone|api.?key)/iu.test(key)), z.union([z.string().max(500), z.number().finite(), z.boolean()])).default({});
const bodySchema = z.object({ title: z.string().trim().min(1).max(180), summary: z.string().trim().max(1000).optional(), content: z.string().max(30000).optional(), category: z.string().trim().max(80).optional(), target_url: z.string().max(2048).optional(), metadata: safeMetadata }).strict().superRefine((body, ctx) => { if (body.target_url && !isSafeContentLink(body.target_url)) ctx.addIssue({ code: 'custom', path: ['target_url'], message: 'Target URL must be a safe internal path or HTTPS URL' }); if (/<\/?[a-z][^>]*>/iu.test(body.title) || (body.summary && /<\/?[a-z][^>]*>/iu.test(body.summary)) || (body.content && /<\/?(script|iframe|object|embed|style)[^>]*>/iu.test(body.content))) ctx.addIssue({ code: 'custom', path: ['content'], message: 'Activity content must not contain active HTML' }); });
const activitySlug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u).max(160);
const draftActivityVersion = z.object({
  expected_updated_at: z.string().datetime(),
  original: z.object({ slug: z.string(), body: z.unknown().refine(value => value !== undefined) }).strict(),
}).strict();
const draftActivityInput = z.union([
  draftActivityVersion.extend({ slug: activitySlug, body: bodySchema }),
  draftActivityVersion.extend({ status: z.literal('archived') }),
]);
const activityInput = z.object({ content_type: z.enum(['news', 'article', 'event', 'skin', 'guide', 'announcement']), slug: activitySlug, status: z.enum(['draft', 'scheduled', 'published', 'paused', 'archived']).default('draft'), starts_at: z.string().datetime().nullable().optional(), ends_at: z.string().datetime().nullable().optional(), body: bodySchema, assets: z.array(z.object({ asset_id: uuid, usage: z.enum(['thumbnail', 'banner', 'poster', 'inline']), sort_order: z.number().int().min(0).max(100).default(0) }).strict()).max(20).default([]), placements: z.array(z.object({ market_id: uuid, placement: z.enum(['home_hero', 'home_banner', 'market_banner', 'game_detail_banner', 'event_banner']), sort_order: z.number().int().min(0).max(100).default(0), starts_at: z.string().datetime().nullable().optional(), ends_at: z.string().datetime().nullable().optional() }).strict()).max(20).default([]), targets: z.array(z.object({ target_type: z.enum(['market', 'product', 'game']), target_id: uuid }).strict()).max(50).default([]) }).strict().superRefine((item, ctx) => { if (item.starts_at && item.ends_at && item.starts_at >= item.ends_at) ctx.addIssue({ code: 'custom', path: ['ends_at'], message: 'End must follow start' }); });
const activityAdminSelect = { id: true, content_type: true, slug: true, status: true, starts_at: true, ends_at: true, published_at: true, body: true, updated_at: true } satisfies Prisma.ContentActivitiesSelect;

function activityWriteFailure(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    throw new ConflictException('Activity type and slug are already in use');
  }
  throw error;
}
const promotionInput = z.object({ code: z.string().trim().min(3).max(64).regex(/^[A-Za-z0-9_-]+$/u), name: z.string().trim().min(1).max(160), status: z.enum(['draft', 'active', 'paused', 'expired']).default('draft'), discount_type: z.enum(['percent', 'fixed']), discount_value: z.string().regex(/^\d+(?:\.\d{1,8})?$/u), currency_code: z.string().regex(/^[A-Z]{3}$/u).nullable().optional(), starts_at: z.string().datetime(), ends_at: z.string().datetime(), max_redemptions: z.number().int().positive().nullable().optional(), per_user_limit: z.number().int().positive().max(100).default(1), conditions: z.array(z.object({ condition_type: z.enum(['minimum_spend', 'market', 'category', 'customer_segment', 'first_order']), condition_value: z.record(z.string(), z.unknown()), sort_order: z.number().int().min(0).max(100).default(0) }).strict()).max(20).default([]), products: z.array(z.object({ product_id: uuid.optional(), variant_id: uuid.optional() }).strict().refine((item) => Boolean(item.product_id) !== Boolean(item.variant_id), 'Specify exactly one product or variant')).max(500).default([]) }).strict().superRefine((item, ctx) => { if (item.starts_at >= item.ends_at) ctx.addIssue({ code: 'custom', path: ['ends_at'], message: 'End must follow start' }); if (item.discount_type === 'percent' && !isPercentageWithinLimit(item.discount_value)) ctx.addIssue({ code: 'custom', path: ['discount_value'], message: 'Percentage cannot exceed 100' }); if (item.discount_type === 'fixed' && item.discount_value.includes('.')) ctx.addIssue({ code: 'custom', path: ['discount_value'], message: 'Fixed discount must be integer minor units' }); });
const activityPublicSelect = { id: true, content_type: true, slug: true, starts_at: true, ends_at: true, published_at: true, body: true, fromContentActivityAssetsActivityId: { orderBy: { sort_order: 'asc' as const }, where: { relatedAssetId: { scan_status: 'clean', rights_status: 'approved', visibility: 'public' } }, select: { usage: true, sort_order: true, relatedAssetId: { select: { id: true, mime_type: true, storage_key: true, sha256: true } } } }, fromContentActivityPlacementsActivityId: { orderBy: { sort_order: 'asc' as const }, select: { market_id: true, placement: true, sort_order: true } } };
const validMinorAmount = (value: unknown) => typeof value === 'string' && /^(0|[1-9]\d{0,17})$/u.test(value);
const validSpendCondition = (value: Record<string, unknown>) =>
  (value.minimum_minor === undefined || validMinorAmount(value.minimum_minor)) &&
  (value.maximum_discount_minor === undefined || validMinorAmount(value.maximum_discount_minor));

@Injectable()
export class ContentService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  async activities(raw: unknown) {
    const q = pageSchema.parse(raw); const now = new Date();
    const window = [{ OR: [{ starts_at: null }, { starts_at: { lte: now } }] }, { OR: [{ ends_at: null }, { ends_at: { gt: now } }] }];
    const placementWhere: Prisma.ContentActivityPlacementsWhereInput = {
      ...(q.market_id ? { market_id: q.market_id } : {}),
      ...(q.placement ? { placement: q.placement } : {}),
      relatedMarketId: { active: true },
      AND: window,
    };
    const select = {
      ...activityPublicSelect,
      fromContentActivityPlacementsActivityId: { ...activityPublicSelect.fromContentActivityPlacementsActivityId, where: placementWhere },
    };
    const where: Prisma.ContentActivitiesWhereInput = { status: { in: ['published', 'scheduled'] }, AND: [...window, ...(q.category ? [{ body: { path: ['category'], equals: q.category } }] : []), ...(q.featured ? [{ body: { path: ['featured'], equals: true } }] : [])], ...(q.type ? { content_type: q.type } : {}), ...(q.q ? { OR: [{ slug: { contains: q.q, mode: 'insensitive' } }, { body: { path: ['title'], string_contains: q.q } }] } : {}), ...(q.target_id && q.target_type ? { fromContentActivityTargetsActivityId: { some: { target_id: q.target_id, target_type: q.target_type } } } : {}), ...(q.market_id || q.placement ? { fromContentActivityPlacementsActivityId: { some: placementWhere } } : {}) };
    const orderBy = q.sort === 'oldest' ? [{ published_at: 'asc' as const }, { id: 'asc' as const }] : q.sort === 'start_date' ? [{ starts_at: 'asc' as const }, { published_at: 'desc' as const }] : [{ published_at: 'desc' as const }, { id: 'asc' as const }];
    if (q.sort === 'display_order' && q.placement) {
      const clauses: Prisma.Sql[] = [Prisma.sql`a.status IN ('published', 'scheduled')`, Prisma.sql`(a.starts_at IS NULL OR a.starts_at <= ${now})`, Prisma.sql`(a.ends_at IS NULL OR a.ends_at > ${now})`, Prisma.sql`p.placement = ${q.placement}`, Prisma.sql`(p.starts_at IS NULL OR p.starts_at <= ${now})`, Prisma.sql`(p.ends_at IS NULL OR p.ends_at > ${now})`, Prisma.sql`EXISTS (SELECT 1 FROM catalog.markets m WHERE m.id = p.market_id AND m.active)`];
      if (q.market_id) clauses.push(Prisma.sql`p.market_id = ${q.market_id}::uuid`);
      if (q.type) clauses.push(Prisma.sql`a.content_type = ${q.type}`);
      if (q.q) clauses.push(Prisma.sql`(a.slug ILIKE ${`%${q.q}%`} OR a.body->>'title' ILIKE ${`%${q.q}%`})`);
      if (q.category) clauses.push(Prisma.sql`a.body->>'category' = ${q.category}`);
      if (q.featured) clauses.push(Prisma.sql`a.body->>'featured' = 'true'`);
      if (q.target_id && q.target_type) clauses.push(Prisma.sql`EXISTS (SELECT 1 FROM content.activity_targets t WHERE t.activity_id = a.id AND t.target_type = ${q.target_type} AND t.target_id = ${q.target_id}::uuid)`);
      const [total, ids] = await Promise.all([this.prisma.contentActivities.count({ where }), this.prisma.$queryRaw<Array<{ id: string }>>(Prisma.sql`SELECT a.id FROM content.activities a JOIN content.activity_placements p ON p.activity_id = a.id WHERE ${Prisma.join(clauses, ' AND ')} GROUP BY a.id ORDER BY MIN(p.sort_order) ASC, max(a.published_at) DESC NULLS LAST, a.id ASC LIMIT ${q.pageSize} OFFSET ${(q.page - 1) * q.pageSize}`)]);
      if (!ids.length) return { data: [], page: q.page, pageSize: q.pageSize, total };
      const selected = await this.prisma.contentActivities.findMany({ where: { ...where, id: { in: ids.map((item) => item.id) } }, select });
      const byId = new Map(selected.map((item) => [item.id, item]));
      return { data: ids.flatMap((item) => byId.has(item.id) ? [projectPublicActivity(byId.get(item.id)!)] : []), page: q.page, pageSize: q.pageSize, total };
    }
    const offset = (q.page - 1) * q.pageSize;
    const data = await this.prisma.contentActivities.findMany({ where, orderBy, skip: offset, take: q.pageSize, select });
    // A short first page or a nonempty short later page already establishes the total.
    const total = data.length < q.pageSize && (offset === 0 || data.length > 0)
      ? offset + data.length : await this.prisma.contentActivities.count({ where });
    return { data: data.map(projectPublicActivity), page: q.page, pageSize: q.pageSize, total };
  }

  async adminActivities(raw: unknown) {
    const { slug, ...query } = z.object({ slug: activitySlug.optional() }).passthrough().parse(raw);
    const q = pageSchema.parse(query);
    const where: Prisma.ContentActivitiesWhereInput = { ...(slug ? { slug } : {}), ...(q.type ? { content_type: q.type } : {}), ...(q.q ? { OR: [{ slug: { contains: q.q, mode: 'insensitive' } }, { body: { path: ['title'], string_contains: q.q } }] } : {}) };
    const [total, data] = await this.prisma.$transaction([this.prisma.contentActivities.count({ where }), this.prisma.contentActivities.findMany({ where, orderBy: { updated_at: 'desc' }, skip: (q.page - 1) * q.pageSize, take: q.pageSize, select: activityAdminSelect })]);
    return { data, page: q.page, pageSize: q.pageSize, total };
  }

  async adminActivity(id: string) {
    uuid.parse(id);
    const item = await this.prisma.contentActivities.findUnique({ where: { id }, select: activityAdminSelect });
    if (!item) throw new NotFoundException('Activity not found');
    return item;
  }

  async activity(idOrSlug: string) {
    const now = new Date();
    const item = await this.prisma.contentActivities.findFirst({ where: { OR: [{ id: uuid.safeParse(idOrSlug).success ? idOrSlug : undefined }, { slug: idOrSlug }], content_type: { in: ['news', 'article', 'event', 'skin', 'guide', 'announcement'] }, status: { in: ['published', 'scheduled'] }, AND: [{ OR: [{ starts_at: null }, { starts_at: { lte: now } }] }, { OR: [{ ends_at: null }, { ends_at: { gt: now } }] }] }, select: { id: true, content_type: true, slug: true, starts_at: true, ends_at: true, published_at: true, body: true, fromContentActivityAssetsActivityId: { where: { relatedAssetId: { scan_status: 'clean', rights_status: 'approved', visibility: 'public', mime_type: { startsWith: 'image/' } } }, orderBy: { sort_order: 'asc' }, select: { usage: true, sort_order: true, relatedAssetId: { select: { id: true, mime_type: true, storage_key: true, sha256: true } } } } } });
    if (!item) throw new NotFoundException('Activity not found'); return projectPublicActivity(item);
  }

  async createActivity(raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const input = activityInput.parse(raw);
    for (const asset of input.assets) { const found = await this.prisma.mediaAssets.findFirst({ where: { id: asset.asset_id, scan_status: 'clean', rights_status: 'approved', visibility: 'public', mime_type: { startsWith: 'image/' } }, select: { id: true, metadata: true } }); if (!found) throw new BadRequestException('Activity assets must be public, scanned and rights-approved images'); if (asset.usage === 'poster') { const metadata = found.metadata && typeof found.metadata === 'object' && !Array.isArray(found.metadata) ? found.metadata as Record<string, unknown> : {}; const width = metadata.width; const height = metadata.height; if (typeof width !== 'number' || typeof height !== 'number' || width * 9 !== height * 16) throw new BadRequestException('Event posters require verified 16:9 media dimensions'); } }
    for (const p of input.placements) { if (p.starts_at && p.ends_at && p.starts_at >= p.ends_at) throw new BadRequestException('Placement end must follow start'); if (!await this.prisma.catalogMarkets.findFirst({ where: { id: p.market_id, active: true }, select: { id: true } })) throw new BadRequestException('Choose an active market'); }
    for (const target of input.targets) { const exists = target.target_type === 'market' ? await this.prisma.catalogMarkets.findUnique({ where: { id: target.target_id }, select: { id: true } }) : target.target_type === 'product' ? await this.prisma.catalogProducts.findUnique({ where: { id: target.target_id }, select: { id: true } }) : await this.prisma.gameGameDetails.findUnique({ where: { product_id: target.target_id }, select: { product_id: true } }); if (!exists) throw new BadRequestException('Activity target was not found'); }
    return this.prisma.$transaction(async (tx) => {
      const activity = await tx.contentActivities.create({ data: {
        canonical_id: `activity:${randomUUID()}`, content_type: input.content_type, slug: input.slug, author_id: actorId,
        status: input.status, starts_at: input.starts_at ? new Date(input.starts_at) : null,
        ends_at: input.ends_at ? new Date(input.ends_at) : null, published_at: input.status === 'published' ? new Date() : null,
        body: input.body as Prisma.InputJsonObject,
      } }).catch(activityWriteFailure);
      if (input.assets.length) await tx.contentActivityAssets.createMany({ data: input.assets.map((a) => ({ activity_id: activity.id, asset_id: a.asset_id, usage: a.usage, sort_order: a.sort_order })) });
      if (input.placements.length) await tx.contentActivityPlacements.createMany({ data: input.placements.map((p) => ({ activity_id: activity.id, market_id: p.market_id, placement: p.placement, sort_order: p.sort_order, starts_at: p.starts_at ? new Date(p.starts_at) : null, ends_at: p.ends_at ? new Date(p.ends_at) : null })) });
      if (input.targets.length) await tx.contentActivityTargets.createMany({ data: input.targets.map((target) => ({ ...target, activity_id: activity.id })) });
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'content.activity.create', entitySchema: 'content', entityType: 'activities', entityId: activity.id, outcome: 'success', requestId, correlationId }, tx);
      return activity;
    });
  }

  async updateActivity(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    if (raw && typeof raw === 'object' && 'expected_updated_at' in raw) {
      return this.updateDraftActivity(id, raw, actorId, requestId, correlationId);
    }
    const input = activityInput.innerType().partial().strict().parse(raw); if (!Object.keys(input).length) throw new BadRequestException('At least one field is required');
    const before = await this.prisma.contentActivities.findUnique({ where: { id }, select: { content_type: true, slug: true, status: true, starts_at: true, ends_at: true, body: true, _count: { select: { fromContentActivityAssetsActivityId: true, fromContentActivityTargetsActivityId: true, fromContentActivityPlacementsActivityId: true } } } });
    if (!before) throw new NotFoundException('Activity not found');
    if (input.starts_at !== undefined || input.ends_at !== undefined) {
      const start = input.starts_at === undefined ? before.starts_at : input.starts_at ? new Date(input.starts_at) : null;
      const end = input.ends_at === undefined ? before.ends_at : input.ends_at ? new Date(input.ends_at) : null;
      if (start && end && start >= end) throw new BadRequestException('End must follow start');
    }
    if (input.assets) for (const asset of input.assets) { const found = await this.prisma.mediaAssets.findFirst({ where: { id: asset.asset_id, scan_status: 'clean', rights_status: 'approved', visibility: 'public', mime_type: { startsWith: 'image/' } }, select: { id: true, metadata: true } }); if (!found) throw new BadRequestException('Activity assets must be public, scanned and rights-approved images'); if (asset.usage === 'poster') { const metadata = found.metadata && typeof found.metadata === 'object' && !Array.isArray(found.metadata) ? found.metadata as Record<string, unknown> : {}; if (typeof metadata.width !== 'number' || typeof metadata.height !== 'number' || metadata.width * 9 !== metadata.height * 16) throw new BadRequestException('Event posters require verified 16:9 media dimensions'); } }
    if (input.placements) for (const p of input.placements) { if (p.starts_at && p.ends_at && p.starts_at >= p.ends_at) throw new BadRequestException('Placement end must follow start'); if (!await this.prisma.catalogMarkets.findFirst({ where: { id: p.market_id, active: true }, select: { id: true } })) throw new BadRequestException('Choose an active market'); }
    if (input.targets) for (const target of input.targets) { const exists = target.target_type === 'market' ? await this.prisma.catalogMarkets.findUnique({ where: { id: target.target_id }, select: { id: true } }) : target.target_type === 'product' ? await this.prisma.catalogProducts.findUnique({ where: { id: target.target_id }, select: { id: true } }) : await this.prisma.gameGameDetails.findUnique({ where: { product_id: target.target_id }, select: { product_id: true } }); if (!exists) throw new BadRequestException('Activity target was not found'); }
    const { body, starts_at, ends_at, assets, placements, targets, ...fields } = input;
    const result = await this.prisma.$transaction(async (tx) => { const updated = await tx.contentActivities.update({ where: { id }, data: { ...fields, ...(starts_at !== undefined ? { starts_at: starts_at ? new Date(starts_at) : null } : {}), ...(ends_at !== undefined ? { ends_at: ends_at ? new Date(ends_at) : null } : {}), ...(input.status === 'published' ? { published_at: new Date() } : input.status ? { published_at: null } : {}), ...(body ? { body: body as Prisma.InputJsonObject } : {}) } }); if (assets) { await tx.contentActivityAssets.deleteMany({ where: { activity_id: id } }); if (assets.length) await tx.contentActivityAssets.createMany({ data: assets.map((asset) => ({ activity_id: id, asset_id: asset.asset_id, usage: asset.usage, sort_order: asset.sort_order })) }); } if (placements) { await tx.contentActivityPlacements.deleteMany({ where: { activity_id: id } }); if (placements.length) await tx.contentActivityPlacements.createMany({ data: placements.map((p) => ({ activity_id: id, market_id: p.market_id, placement: p.placement, sort_order: p.sort_order, starts_at: p.starts_at ? new Date(p.starts_at) : null, ends_at: p.ends_at ? new Date(p.ends_at) : null })) }); } if (targets) { await tx.contentActivityTargets.deleteMany({ where: { activity_id: id } }); if (targets.length) await tx.contentActivityTargets.createMany({ data: targets.map((target) => ({ ...target, activity_id: id })) }); } return updated; });
    const beforeBody = before.body && typeof before.body === 'object' && !Array.isArray(before.body) ? before.body as Record<string, unknown> : {};
    const changes: Array<{ fieldName: string; before: unknown; after: unknown }> = [];
    for (const field of ['content_type', 'slug', 'status'] as const) if (input[field] !== undefined && input[field] !== before[field]) changes.push({ fieldName: field, before: before[field], after: input[field] });
    for (const field of ['starts_at', 'ends_at'] as const) if (input[field] !== undefined) { const prior = before[field]?.toISOString() ?? null; if (input[field] !== prior) changes.push({ fieldName: field, before: prior, after: input[field] }); }
    if (body) for (const field of ['title', 'summary', 'category', 'target_url'] as const) if (body[field] !== beforeBody[field]) changes.push({ fieldName: `body_${field}`, before: beforeBody[field] ?? null, after: body[field] ?? null });
    if (assets) changes.push({ fieldName: 'asset_count', before: before._count.fromContentActivityAssetsActivityId, after: assets.length });
    if (placements) changes.push({ fieldName: 'placement_count', before: before._count.fromContentActivityPlacementsActivityId, after: placements.length });
    if (targets) changes.push({ fieldName: 'target_count', before: before._count.fromContentActivityTargetsActivityId, after: targets.length });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'content.activity.update', entitySchema: 'content', entityType: 'activities', entityId: id, outcome: 'success', requestId, correlationId, changes }); return result;
  }

  private async updateDraftActivity(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const input = draftActivityInput.parse(raw);
    const { expected_updated_at, original } = input;
    const expected = new Date(expected_updated_at);
    const nextMillisecond = new Date(expected.getTime() + 1);
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.contentActivities.findUnique({ where: { id }, select: { slug: true, body: true } });
      if (!before) throw new NotFoundException('Activity not found');
      const updated = await tx.contentActivities.update({
        where: { id, status: 'draft', updated_at: { gte: expected, lt: nextMillisecond }, slug: original.slug,
          body: { equals: original.body === null ? Prisma.JsonNull : original.body as Prisma.InputJsonValue } },
        data: {
          ...('status' in input
            ? { status: input.status, published_at: null }
            : { slug: input.slug, body: input.body as Prisma.InputJsonObject }),
          updated_at: new Date(Math.max(Date.now(), nextMillisecond.getTime())),
        },
        select: activityAdminSelect,
      }).catch((error: unknown) => {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
          throw new ConflictException('Activity changed; reload the draft before updating');
        }
        return activityWriteFailure(error);
      });
      if ('status' in input) {
        await this.audit.record({
          actorUserId: actorId, actorType: 'user', action: 'content.activity.archive', entitySchema: 'content', entityType: 'activities',
          entityId: id, outcome: 'success', requestId, correlationId,
          changes: [{ fieldName: 'status', before: 'draft', after: input.status }],
        }, tx);
        return updated;
      }
      const { slug, body } = input;
      const beforeBody: Record<string, unknown> = before.body && typeof before.body === 'object' && !Array.isArray(before.body) ? before.body : {};
      const changes: Array<{ fieldName: string; before: unknown; after: unknown }> = [];
      if (slug !== before.slug) changes.push({ fieldName: 'slug', before: before.slug, after: slug });
      for (const field of ['title', 'summary', 'category', 'target_url'] as const) {
        if (body[field] !== beforeBody[field]) changes.push({ fieldName: `body_${field}`, before: beforeBody[field] ?? null, after: body[field] ?? null });
      }
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'content.activity.update', entitySchema: 'content', entityType: 'activities', entityId: id, outcome: 'success', requestId, correlationId, changes }, tx);
      return updated;
    });
  }

  async promotions() { const now = new Date(); return this.prisma.contentPromotions.findMany({ where: { status: 'active', starts_at: { lte: now }, ends_at: { gt: now }, fromContentPromotionConditionsPromotionId: { none: { condition_type: 'customer_segment' } } }, orderBy: { ends_at: 'asc' }, take: 100, select: { id: true, code: true, name: true, discount_type: true, discount_value: true, currency_code: true, starts_at: true, ends_at: true } }).then((items) => items.map((item) => ({ ...item, discount_value: item.discount_value.toString() }))); }

  async promotion(idOrCode: string) { const now = new Date(); const item = await this.prisma.contentPromotions.findFirst({ where: { OR: [{ id: uuid.safeParse(idOrCode).success ? idOrCode : undefined }, { code: idOrCode.toUpperCase() }], status: 'active', starts_at: { lte: now }, ends_at: { gt: now }, fromContentPromotionConditionsPromotionId: { none: { condition_type: 'customer_segment' } } }, select: { id: true, code: true, name: true, discount_type: true, discount_value: true, currency_code: true, starts_at: true, ends_at: true } }); if (!item) throw new NotFoundException('Promotion not found'); return { ...item, discount_value: item.discount_value.toString() }; }

  async myCoupons(userId: string) {
    const now = new Date();
    const assignments = await this.prisma.accessUserRoles.findMany({
      where: { user_id: userId, revoked_at: null, valid_from: { lte: now }, OR: [{ valid_until: null }, { valid_until: { gt: now } }] },
      select: { relatedRoleId: { select: { code: true } } },
    });
    const roles = new Set(assignments.map((assignment) => assignment.relatedRoleId.code));
    const matches = [
      { condition_value: { path: ['user_ids'], array_contains: [userId] } },
      ...[...roles].map((role) => ({ condition_value: { path: ['role_codes'], array_contains: [role] } })),
    ];
    const result = [];
    let cursor: string | undefined;
    do {
      const promotions = await this.prisma.contentPromotions.findMany({
        where: { status: 'active', starts_at: { lte: now }, ends_at: { gt: now },
          fromContentPromotionConditionsPromotionId: { some: { condition_type: 'customer_segment', OR: matches } } },
        orderBy: [{ ends_at: 'asc' }, { id: 'asc' }], take: 100, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        select: { id: true, code: true, name: true, discount_type: true, discount_value: true, currency_code: true, ends_at: true, max_redemptions: true, per_user_limit: true,
          fromContentPromotionConditionsPromotionId: { where: { condition_type: 'customer_segment' }, select: { condition_value: true } } },
      });
      for (const promotion of promotions) {
        if (result.length >= 100) break;
        const eligible = promotion.fromContentPromotionConditionsPromotionId.every((condition) => {
          const value = condition.condition_value && typeof condition.condition_value === 'object' && !Array.isArray(condition.condition_value) ? condition.condition_value as Record<string, unknown> : {};
          const users = Array.isArray(value.user_ids) ? value.user_ids : [];
          const codes = Array.isArray(value.role_codes) ? value.role_codes : [];
          return users.includes(userId) || codes.some((code) => typeof code === 'string' && roles.has(code));
        });
        if (!eligible || !promotion.fromContentPromotionConditionsPromotionId.length) continue;
        const [globalUses, userUses] = await Promise.all([
          this.prisma.contentPromotionRedemptions.count({ where: { promotion_id: promotion.id } }),
          this.prisma.contentPromotionRedemptions.count({ where: { promotion_id: promotion.id, user_id: userId } }),
        ]);
        if ((promotion.max_redemptions !== null && globalUses >= promotion.max_redemptions) || userUses >= promotion.per_user_limit) continue;
        result.push({ id: promotion.id, code: promotion.code, name: promotion.name, discount_type: promotion.discount_type, discount_value: promotion.discount_value.toString(), currency_code: promotion.currency_code, ends_at: promotion.ends_at });
      }
      cursor = promotions.length === 100 && result.length < 100 ? promotions[99]?.id : undefined;
    } while (cursor);
    return result;
  }

  async activityCategories() { const now = new Date(); const items = await this.prisma.contentActivities.findMany({ where: { status: { in: ['published', 'scheduled'] }, AND: [{ OR: [{ starts_at: null }, { starts_at: { lte: now } }] }, { OR: [{ ends_at: null }, { ends_at: { gt: now } }] }] }, take: 500, select: { body: true } }); const categories = new Set<string>(); for (const item of items) { const body = item.body as Record<string, unknown>; if (typeof body.category === 'string' && body.category.trim()) categories.add(body.category.trim()); } return [...categories].sort((a, b) => a.localeCompare(b)); }

  async updateDraftCouponAccounts(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const { user_ids } = z.object({ user_ids: z.array(uuid).max(500) }).strict().parse(raw);
    const users = [...new Set(user_ids)];
    const result = await this.prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRawUnsafe<Array<{ status: string }>>('SELECT status FROM content.promotions WHERE id = $1::uuid FOR UPDATE', id);
      if (!rows.length) throw new NotFoundException('Promotion not found');
      if (rows[0]!.status !== 'draft') throw new ConflictException('Only draft coupons can be edited');
      const allConditions = await tx.contentPromotionConditions.findMany({ where: { promotion_id: id } });
      const conditions = allConditions.filter((condition) => condition.condition_type === 'customer_segment');
      if (conditions.length > 1) throw new ConflictException('Multiple customer segments require manual review');
      const existing = conditions[0];
      const value = existing?.condition_value && typeof existing.condition_value === 'object' && !Array.isArray(existing.condition_value) ? existing.condition_value as Prisma.InputJsonObject : {};
      if (existing) await tx.contentPromotionConditions.update({ where: { id: existing.id }, data: { condition_value: { ...value, user_ids: users } } });
      else {
        const used = new Set(allConditions.map((condition) => condition.sort_order));
        const sortOrder = Array.from({ length: 101 }, (_, index) => index).find((index) => !used.has(index));
        if (sortOrder === undefined) throw new ConflictException('No available condition position');
        await tx.contentPromotionConditions.create({ data: { promotion_id: id, condition_type: 'customer_segment', condition_value: { user_ids: users }, sort_order: sortOrder } });
      }
      await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'content.promotion.accounts.update', entitySchema: 'content', entityType: 'promotions', entityId: id, outcome: 'success', requestId, correlationId, changes: [{ fieldName: 'account_count', before: null, after: users.length, redactionClass: 'public' }] }, tx);
      return { promotion_id: id, account_count: users.length };
    });
    return result;
  }

  async adminPromotions(raw: unknown) {
    const q = pageSchema.parse(raw); const where: Prisma.ContentPromotionsWhereInput = q.q ? { OR: [{ code: { contains: q.q, mode: 'insensitive' } }, { name: { contains: q.q, mode: 'insensitive' } }] } : {};
    const [total, data] = await this.prisma.$transaction([this.prisma.contentPromotions.count({ where }), this.prisma.contentPromotions.findMany({ where, orderBy: { updated_at: 'desc' }, skip: (q.page - 1) * q.pageSize, take: q.pageSize, select: { id: true, code: true, name: true, status: true, discount_type: true, discount_value: true, currency_code: true, starts_at: true, ends_at: true, max_redemptions: true, per_user_limit: true, fromContentPromotionConditionsPromotionId: { orderBy: { sort_order: 'asc' } }, fromContentPromotionProductsPromotionId: true } })]);
    return { data: data.map((item) => ({ ...item, discount_value: item.discount_value.toString() })), page: q.page, pageSize: q.pageSize, total };
  }

  async promotionUsage(id: string) { uuid.parse(id); const promotion = await this.prisma.contentPromotions.findUnique({ where: { id }, select: { id: true, max_redemptions: true, per_user_limit: true } }); if (!promotion) throw new NotFoundException('Promotion not found'); const redeemed = await this.prisma.contentPromotionRedemptions.count({ where: { promotion_id: id } }); return { promotion_id: id, redeemed, max_redemptions: promotion.max_redemptions, per_user_limit: promotion.per_user_limit }; }

  async createPromotion(raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const input = promotionInput.parse(raw);
    if (input.discount_type === 'fixed' && !input.currency_code) throw new BadRequestException('Fixed discounts require a currency');
    if (input.conditions.some((item) => item.condition_type === 'minimum_spend' && !validSpendCondition(item.condition_value))) throw new BadRequestException('Spend thresholds must use non-negative integer minor units');
    const result = await this.prisma.$transaction(async (tx) => { const item = await tx.contentPromotions.create({ data: { code: input.code.toUpperCase(), name: input.name, status: input.status, discount_type: input.discount_type, discount_value: new Prisma.Decimal(input.discount_value), currency_code: input.currency_code, starts_at: new Date(input.starts_at), ends_at: new Date(input.ends_at), max_redemptions: input.max_redemptions, per_user_limit: input.per_user_limit } }); if (input.conditions.length) await tx.contentPromotionConditions.createMany({ data: input.conditions.map((c) => ({ promotion_id: item.id, condition_type: c.condition_type, condition_value: c.condition_value as Prisma.InputJsonObject, sort_order: c.sort_order })) }); if (input.products.length) await tx.contentPromotionProducts.createMany({ data: input.products.map((p) => ({ promotion_id: item.id, product_id: p.product_id, variant_id: p.variant_id })) }); return item; });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'content.promotion.create', entitySchema: 'content', entityType: 'promotions', entityId: result.id, outcome: 'success', requestId, correlationId }); return { ...result, discount_value: result.discount_value.toString() };
  }

  async updatePromotion(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id); const input = promotionInput.innerType().partial().strict().parse(raw); if (!Object.keys(input).length) throw new BadRequestException('At least one field is required');
    const before = await this.prisma.contentPromotions.findUnique({ where: { id }, select: { code: true, name: true, status: true, discount_type: true, discount_value: true, currency_code: true, starts_at: true, ends_at: true, max_redemptions: true, per_user_limit: true, _count: { select: { fromContentPromotionConditionsPromotionId: true, fromContentPromotionProductsPromotionId: true } } } });
    if (!before) throw new NotFoundException('Promotion not found');
    const type = input.discount_type ?? before.discount_type;
    const value = input.discount_value ?? before.discount_value.toString();
    const currency = input.currency_code === undefined ? before.currency_code : input.currency_code;
    const startsAt = input.starts_at ? new Date(input.starts_at) : before.starts_at;
    const endsAt = input.ends_at ? new Date(input.ends_at) : before.ends_at;
    if (startsAt >= endsAt) throw new BadRequestException('End must follow start');
    if (type === 'percent' && !isPercentageWithinLimit(value)) throw new BadRequestException('Percentage cannot exceed 100');
    if (type === 'fixed' && value.includes('.')) throw new BadRequestException('Fixed discount must be integer minor units');
    if (type === 'fixed' && !currency) throw new BadRequestException('Fixed discounts require a currency');
    if (input.conditions?.some((item) => item.condition_type === 'minimum_spend' && !validSpendCondition(item.condition_value))) throw new BadRequestException('Spend thresholds must use non-negative integer minor units');
    const { conditions, products, ...fields } = input;
    const result = await this.prisma.$transaction(async (tx) => { const updated = await tx.contentPromotions.update({ where: { id }, data: { ...fields, ...(input.discount_value ? { discount_value: new Prisma.Decimal(input.discount_value) } : {}), ...(input.starts_at ? { starts_at: new Date(input.starts_at) } : {}), ...(input.ends_at ? { ends_at: new Date(input.ends_at) } : {}) } }); if (conditions) { await tx.contentPromotionConditions.deleteMany({ where: { promotion_id: id } }); if (conditions.length) await tx.contentPromotionConditions.createMany({ data: conditions.map((condition) => ({ promotion_id: id, condition_type: condition.condition_type, condition_value: condition.condition_value as Prisma.InputJsonObject, sort_order: condition.sort_order })) }); } if (products) { await tx.contentPromotionProducts.deleteMany({ where: { promotion_id: id } }); if (products.length) await tx.contentPromotionProducts.createMany({ data: products.map((product) => ({ promotion_id: id, product_id: product.product_id, variant_id: product.variant_id })) }); } return updated; });
    const changes: Array<{ fieldName: string; before: unknown; after: unknown }> = [];
    for (const field of ['code', 'name', 'status', 'discount_type', 'currency_code', 'max_redemptions', 'per_user_limit'] as const) if (input[field] !== undefined && input[field] !== before[field]) changes.push({ fieldName: field, before: before[field], after: input[field] });
    if (input.discount_value !== undefined && input.discount_value !== before.discount_value.toString()) changes.push({ fieldName: 'discount_value', before: before.discount_value.toString(), after: input.discount_value });
    for (const field of ['starts_at', 'ends_at'] as const) if (input[field] !== undefined && input[field] !== before[field].toISOString()) changes.push({ fieldName: field, before: before[field].toISOString(), after: input[field] });
    if (conditions) changes.push({ fieldName: 'condition_count', before: before._count.fromContentPromotionConditionsPromotionId, after: conditions.length });
    if (products) changes.push({ fieldName: 'eligible_product_count', before: before._count.fromContentPromotionProductsPromotionId, after: products.length });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'content.promotion.update', entitySchema: 'content', entityType: 'promotions', entityId: id, outcome: 'success', requestId, correlationId, changes }); return { ...result, discount_value: result.discount_value.toString() };
  }

  async evaluatePromotion(raw: unknown, userId: string) {
    const input = promotionEvaluationRequestSchema.parse(raw); const now = new Date();
    const promo = await this.prisma.contentPromotions.findFirst({ where: { code: input.code.toUpperCase(), status: 'active', starts_at: { lte: now }, ends_at: { gt: now } }, include: { fromContentPromotionConditionsPromotionId: true, fromContentPromotionProductsPromotionId: true } });
    if (!promo) return { eligible: false, reason: 'promotion_unavailable' };
    let customerSegmentEligible = true;
    for (const condition of promo.fromContentPromotionConditionsPromotionId.filter((item) => item.condition_type === 'customer_segment').map((item) => ({ value: item.condition_value && typeof item.condition_value === 'object' && !Array.isArray(item.condition_value) ? item.condition_value as Record<string, unknown> : {} }))) {
      const userIds = Array.isArray(condition.value.user_ids) ? condition.value.user_ids.filter((value): value is string => typeof value === 'string') : [];
      const roleCodes = Array.isArray(condition.value.role_codes) ? condition.value.role_codes.filter((value): value is string => typeof value === 'string') : [];
      const matchesUser = userIds.includes(userId);
      const matchesRole = roleCodes.length > 0 && Boolean(await this.prisma.accessUserRoles.findFirst({ where: { user_id: userId, revoked_at: null, valid_from: { lte: now }, OR: [{ valid_until: null }, { valid_until: { gt: now } }], relatedRoleId: { code: { in: roleCodes } } }, select: { id: true } }));
      customerSegmentEligible = customerSegmentEligible && (matchesUser || matchesRole);
    }
    if (!customerSegmentEligible) return { eligible: false, reason: 'promotion_unavailable' };
    if (promo.currency_code && promo.currency_code.trim() !== input.currency_code) return { eligible: false, reason: 'currency_mismatch' };
    const subtotal = BigInt(input.subtotal_minor); const items = input.items; let cap: bigint | undefined;
    const calculatedSubtotal = items.reduce((sum, item) => sum + BigInt(item.line_subtotal_minor), 0n);
    if (calculatedSubtotal !== subtotal) throw new BadRequestException('Subtotal must equal the submitted line totals');
    const conditions = promo.fromContentPromotionConditionsPromotionId.map((condition) => ({
      type: condition.condition_type,
      value: condition.condition_value && typeof condition.condition_value === 'object' && !Array.isArray(condition.condition_value) ? condition.condition_value as Record<string, unknown> : {},
    }));
    for (const condition of conditions) {
      if (condition.type !== 'minimum_spend') continue;
      if (!validSpendCondition(condition.value)) return { eligible: false, reason: 'promotion_unavailable' };
      if (typeof condition.value.maximum_discount_minor === 'string') {
        const limit = BigInt(condition.value.maximum_discount_minor);
        if (cap === undefined || limit < cap) cap = limit;
      }
    }
    const [globalUses, userUses] = await Promise.all([this.prisma.contentPromotionRedemptions.count({ where: { promotion_id: promo.id } }), this.prisma.contentPromotionRedemptions.count({ where: { promotion_id: promo.id, user_id: userId } })]);
    const needsFirstOrder = conditions.some((condition) => condition.type === 'first_order');
    const priorCompletedOrders = needsFirstOrder ? await this.prisma.commerceOrders.count({ where: { user_id: userId, status: 'completed' } }) : 0;
    const categoryIds = conditions.flatMap((condition) => condition.type === 'category' && typeof condition.value.category_id === 'string' ? [condition.value.category_id] : []);
    const categoryLinks = categoryIds.length ? await this.prisma.catalogProductCategories.findMany({ where: { category_id: { in: categoryIds }, product_id: { in: items.map((item) => item.product_id) } }, select: { category_id: true } }) : [];
    const failure = promotionEligibilityFailure({ subtotalMinor: subtotal, marketId: input.market_id, lines: items.map((item) => ({ productId: item.product_id, variantId: item.variant_id })), eligibleProducts: promo.fromContentPromotionProductsPromotionId.map((item) => ({ productId: item.product_id, variantId: item.variant_id })), eligibleCategoryIds: new Set(categoryLinks.map((item) => item.category_id)), conditions, priorCompletedOrders, customerSegmentEligible, globalUses, userUses, maxRedemptions: promo.max_redemptions, perUserLimit: promo.per_user_limit });
    if (failure) return { eligible: false, reason: failure };
    let scopedItems = items;
    if (promo.fromContentPromotionProductsPromotionId.length) scopedItems = scopedItems.filter((line) => promo.fromContentPromotionProductsPromotionId.some((target) => target.product_id === line.product_id || (target.variant_id && target.variant_id === line.variant_id)));
    if (categoryIds.length) { const eligibleProductIds = new Set((await this.prisma.catalogProductCategories.findMany({ where: { category_id: { in: categoryIds }, product_id: { in: scopedItems.map((item) => item.product_id) } }, select: { product_id: true } })).map((link) => link.product_id)); scopedItems = scopedItems.filter((line) => eligibleProductIds.has(line.product_id)); }
    const discountBase = scopedItems.reduce((sum, item) => sum + BigInt(item.line_subtotal_minor), 0n);
    const discountMinor = calculatePromotionDiscount(discountBase, promo.discount_type as 'percent' | 'fixed', promo.discount_value.toString(), cap);
    return { eligible: discountMinor > 0n, reason: discountMinor > 0n ? 'eligible' : 'zero_discount', promotion: { id: promo.id, code: promo.code, name: promo.name }, currency_code: input.currency_code, discount_minor: discountMinor.toString(), payable_minor: (subtotal - discountMinor).toString(), stacking: false, redemption_reserved: false };
  }
}
