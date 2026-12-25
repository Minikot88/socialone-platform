import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { MarketplaceContactCrypto } from './contact-crypto.js';
import { affiliateClickReferrerHost, isPlainListingText, isSafeExternalUrl, memberMayEditListing, memberOwnsListing, publicationBlocker, summarizeVerifiedCommissions } from './marketplace-validation.js';
import { z } from 'zod';

const uuid = z.string().uuid();
const safePublicFeatures = z.record(z.string(), z.union([z.string().max(500), z.number().finite(), z.boolean()])).refine((fields) => Object.keys(fields).every((key) => /^[a-z][a-z0-9_-]{0,63}$/iu.test(key) && !/(password|token|secret|credential|authorization|api.?key|cookie|email|phone|contact)/iu.test(key)), 'Feature keys must not contain private or credential data');
const basePageSchema = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(24), q: z.string().trim().max(120).optional(), game_id: uuid.optional(), category_id: uuid.optional(), brand_id: uuid.optional(), currency_code: z.string().regex(/^[A-Z]{3}$/).optional(), sort: z.enum(['newest', 'price_asc', 'price_desc', 'name']).default('newest') }).strict();
const pageSchema = basePageSchema.superRefine((query, context) => { if ((query.sort === 'price_asc' || query.sort === 'price_desc') && !query.currency_code) context.addIssue({ code: 'custom', path: ['currency_code'], message: 'Price sorting requires a currency code' }); });
const gearPageSchema = basePageSchema.omit({ game_id: true, currency_code: true }).extend({ sort: z.enum(['newest', 'name']).default('newest') });
const listingInput = z.object({ game_id: uuid, title: z.string().trim().min(4).max(180), description: z.string().trim().min(20).max(8000), asking_price_minor: z.string().regex(/^[1-9]\d{0,14}$/), currency_code: z.string().regex(/^[A-Z]{3}$/), policy_accepted: z.literal(true), rank: z.string().trim().max(80).optional(), level: z.number().int().min(1).max(100000).optional(), region_code: z.string().trim().max(32).optional(), features: safePublicFeatures.default({}) }).strict();
const contactInput = z.object({ channel: z.enum(['website', 'discord', 'telegram', 'email']), value: z.string().trim().min(3).max(500) }).strict();
const imageInput = z.object({ asset_id: uuid, sort_order: z.number().int().min(0).max(100).default(0) }).strict();
const reportInput = z.object({ reason_code: z.enum(['scam', 'prohibited', 'misleading', 'duplicate', 'unsafe_contact', 'other']), details: z.string().trim().max(2000).optional() }).strict();
const gearInput = z.object({ market_id: uuid, brand_id: uuid.optional(), manufacturer_brand_id: uuid.optional(), slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(160), name: z.string().trim().min(1).max(240), description: z.string().max(10000).optional(), status: z.enum(['draft', 'published', 'archived']).default('draft'), specifications: safePublicFeatures.default({}), warranty_months: z.number().int().min(0).max(1200).optional(), featured: z.boolean().default(false) }).strict();
const affiliateInput = z.object({ program_id: uuid, destination_url: z.string().url().max(2048), valid_from: z.string().datetime(), valid_until: z.string().datetime().optional(), commission_rate: z.string().regex(/^(0(\.\d{1,5})?|1(\.0{1,5})?)$/).optional(), status: z.enum(['draft', 'active', 'inactive']).default('draft') }).strict();
const listingStatuses = ['draft', 'pending_review', 'published', 'unpublished', 'rejected', 'archived'] as const;
const listingPublicSelect = { id: true, title: true, description: true, status: true, published_at: true, created_at: true, fromMarketplaceListingDetailsListingId: { select: { game_id: true, rank: true, level: true, region_code: true, features: true, relatedGameId: { select: { relatedProductId: { select: { slug: true, name: true } } } } } }, fromMarketplaceListingImagesListingId: { where: { relatedAssetId: { scan_status: 'clean', rights_status: 'approved', visibility: 'public' } }, orderBy: { sort_order: 'asc' }, select: { sort_order: true, relatedAssetId: { select: { id: true, mime_type: true } } } }, fromMarketplaceListingContactsListingId: { where: { active: true, verified_at: { not: null } }, select: { id: true, channel: true } } } satisfies Prisma.MarketplaceListingsSelect;
const privateField = /(password|token|secret|credential|authorization|api.?key|cookie|email|phone|contact)/iu;

function listingFeatures(features: Prisma.JsonValue | null, askingPrice?: string, currency?: string) {
  const source = features && typeof features === 'object' && !Array.isArray(features) ? features as Record<string, Prisma.JsonValue> : {};
  const storedPrice = typeof source.asking_price_minor === 'string' ? source.asking_price_minor : askingPrice;
  const storedCurrency = typeof source.currency_code === 'string' ? source.currency_code : currency;
  const details = { ...source };
  delete details.asking_price_minor;
  delete details.currency_code;
  const publicDetails = Object.fromEntries(Object.entries(details).filter(([key, value]) => !privateField.test(key) && (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')));
  return { asking_price_minor: storedPrice ?? null, currency_code: storedCurrency ?? null, features: publicDetails };
}

function safeSpecifications(value: Prisma.JsonValue | null) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value as Record<string, Prisma.JsonValue>).filter(([key, item]) => !privateField.test(key) && (typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean')));
}

@Injectable()
export class MarketplaceService {
  private readonly contactCrypto?: MarketplaceContactCrypto;
  constructor(private readonly prisma: PrismaService, private readonly catalog: CatalogService, private readonly audit: AuditService, @Inject(ConfigService) config: ConfigService) {
    const key = config.get<string>('MARKETPLACE_CONTACT_ENCRYPTION_KEY');
    if (key) this.contactCrypto = new MarketplaceContactCrypto(key, config.get<string>('MARKETPLACE_CONTACT_ENCRYPTION_KEY_VERSION', 'v1'));
  }

  async listingCategories() {
    const products = await this.prisma.catalogProducts.findMany({ where: { product_type: 'game', status: 'published', fromCatalogProductCategoriesProductId: { some: {} } }, select: { fromCatalogProductCategoriesProductId: { select: { relatedCategoryId: { select: { id: true, code: true, name: true, slug: true, sort_order: true, active: true } } } } }, take: 500 });
    const items = new Map<string, { id: string; code: string; name: string; slug: string; sort_order: number; active: boolean }>();
    for (const product of products) for (const link of product.fromCatalogProductCategoriesProductId) if (link.relatedCategoryId.active) items.set(link.relatedCategoryId.id, link.relatedCategoryId);
    return [...items.values()].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
  }

  async listings(raw: unknown) {
    const query = pageSchema.parse(raw);
    const where: Prisma.MarketplaceListingsWhereInput = { status: 'published', ...(query.game_id || query.brand_id ? { fromMarketplaceListingDetailsListingId: { is: { ...(query.game_id ? { game_id: query.game_id } : {}), ...(query.brand_id ? { relatedGameId: { is: { publisher_brand_id: query.brand_id } } } : {}) } } } : {}), ...(query.category_id ? { relatedProductId: { is: { fromCatalogProductCategoriesProductId: { some: { category_id: query.category_id } } } } } : {}), ...(query.q ? { OR: [{ title: { contains: query.q, mode: 'insensitive' } }, { description: { contains: query.q, mode: 'insensitive' } }] } : {}) };
    let total: number;
    let data: Prisma.MarketplaceListingsGetPayload<{ select: typeof listingPublicSelect }>[];
    if (query.sort === 'price_asc' || query.sort === 'price_desc') {
      const clauses: Prisma.Sql[] = [Prisma.sql`l.status = 'published'`];
      if (query.game_id) clauses.push(Prisma.sql`d.game_id = ${query.game_id}::uuid`);
      if (query.brand_id) clauses.push(Prisma.sql`EXISTS (SELECT 1 FROM game.game_details gd WHERE gd.product_id = d.game_id AND gd.publisher_brand_id = ${query.brand_id}::uuid)`);
      if (query.category_id) clauses.push(Prisma.sql`EXISTS (SELECT 1 FROM catalog.product_categories pc WHERE pc.product_id = l.product_id AND pc.category_id = ${query.category_id}::uuid)`);
      if (query.currency_code) clauses.push(Prisma.sql`d.features->>'currency_code' = ${query.currency_code}`);
      if (query.q) clauses.push(Prisma.sql`(l.title ILIKE ${`%${query.q}%`} OR l.description ILIKE ${`%${query.q}%`})`);
      const counts = await this.prisma.$queryRaw<Array<{ count: bigint }>>(Prisma.sql`SELECT count(*)::bigint AS count FROM marketplace.listings l JOIN marketplace.listing_details d ON d.listing_id = l.id WHERE ${Prisma.join(clauses, ' AND ')}`);
      total = Number(counts[0]?.count ?? 0);
      const ids = await this.prisma.$queryRaw<Array<{ id: string }>>(Prisma.sql`SELECT l.id FROM marketplace.listings l JOIN marketplace.listing_details d ON d.listing_id = l.id WHERE ${Prisma.join(clauses, ' AND ')} ORDER BY NULLIF(d.features->>'asking_price_minor', '')::numeric ${Prisma.raw(query.sort === 'price_asc' ? 'ASC' : 'DESC')} NULLS LAST, l.published_at DESC NULLS LAST LIMIT ${query.pageSize} OFFSET ${(query.page - 1) * query.pageSize}`);
      const selected = await this.prisma.marketplaceListings.findMany({ where: { id: { in: ids.map((item) => item.id) } }, select: listingPublicSelect });
      const ordered = new Map(selected.map((item) => [item.id, item]));
      data = ids.flatMap(({ id }) => { const item = ordered.get(id); return item ? [item] : []; });
    } else {
      const result = await Promise.all([this.prisma.marketplaceListings.count({ where }), this.prisma.marketplaceListings.findMany({ where, orderBy: query.sort === 'name' ? { title: 'asc' } : { published_at: 'desc' }, skip: (query.page - 1) * query.pageSize, take: query.pageSize, select: listingPublicSelect })]);
      total = result[0];
      data = result[1];
    }
    return { data: data.map((item) => ({ ...item, details: item.fromMarketplaceListingDetailsListingId ? { game: item.fromMarketplaceListingDetailsListingId.relatedGameId.relatedProductId, rank: item.fromMarketplaceListingDetailsListingId.rank, level: item.fromMarketplaceListingDetailsListingId.level, region_code: item.fromMarketplaceListingDetailsListingId.region_code, ...listingFeatures(item.fromMarketplaceListingDetailsListingId.features) } : null, images: item.fromMarketplaceListingImagesListingId, contact_channels: item.fromMarketplaceListingContactsListingId.map((contact) => contact.channel), fromMarketplaceListingDetailsListingId: undefined, fromMarketplaceListingImagesListingId: undefined, fromMarketplaceListingContactsListingId: undefined })), page: query.page, pageSize: query.pageSize, total };
  }

  async listingDetail(id: string) {
    uuid.parse(id);
    const item = await this.prisma.marketplaceListings.findFirst({ where: { id, status: 'published' }, select: { id: true, title: true, description: true, status: true, published_at: true, created_at: true, fromMarketplaceListingDetailsListingId: { select: { game_id: true, rank: true, level: true, region_code: true, features: true, relatedGameId: { select: { relatedProductId: { select: { slug: true, name: true } } } } } }, fromMarketplaceListingImagesListingId: { where: { relatedAssetId: { scan_status: 'clean', rights_status: 'approved', visibility: 'public' } }, orderBy: { sort_order: 'asc' }, select: { sort_order: true, relatedAssetId: { select: { id: true, storage_key: true, mime_type: true } } } }, fromMarketplaceListingContactsListingId: { where: { active: true, verified_at: { not: null } }, select: { id: true, channel: true, contact_ciphertext: true } } } });
    if (!item) throw new NotFoundException('Listing not found');
    const contacts = item.fromMarketplaceListingContactsListingId.map(({ id: contactId, channel, contact_ciphertext }) => ({ id: contactId, channel, value: this.decryptContact(contact_ciphertext) }));
    const details = item.fromMarketplaceListingDetailsListingId;
    return { id: item.id, title: item.title, description: item.description, status: item.status, published_at: item.published_at, created_at: item.created_at, game: details ? details.relatedGameId.relatedProductId : null, game_id: details?.game_id, rank: details?.rank, level: details?.level, region_code: details?.region_code, ...(details ? listingFeatures(details.features) : {}), images: item.fromMarketplaceListingImagesListingId, contacts };
  }

  async myListings(actorId: string, raw: unknown) {
    const query = pageSchema.parse(raw);
    const where: Prisma.MarketplaceListingsWhereInput = { seller_id: actorId, ...(query.q ? { OR: [{ title: { contains: query.q, mode: 'insensitive' } }, { description: { contains: query.q, mode: 'insensitive' } }] } : {}) };
    const [total, data] = await this.prisma.$transaction([this.prisma.marketplaceListings.count({ where }), this.prisma.marketplaceListings.findMany({ where, orderBy: { updated_at: 'desc' }, skip: (query.page - 1) * query.pageSize, take: query.pageSize, select: { id: true, title: true, status: true, created_at: true, updated_at: true, fromMarketplaceListingDetailsListingId: { select: { game_id: true, features: true } }, _count: { select: { fromMarketplaceListingReportsListingId: true } } } })]);
    return { data, page: query.page, pageSize: query.pageSize, total };
  }

  async createListing(raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const input = listingInput.parse(raw);
    if (!isPlainListingText(input.title) || !isPlainListingText(input.description)) throw new BadRequestException('Listing content must be plain text');
    const game = await this.prisma.gameGameDetails.findUnique({ where: { product_id: input.game_id }, select: { product_id: true, relatedProductId: { select: { status: true, product_type: true, name: true } } } });
    if (!game || game.relatedProductId.product_type !== 'game' || game.relatedProductId.status !== 'published') throw new BadRequestException('Choose an available game');
    const features = { ...input.features, asking_price_minor: input.asking_price_minor, currency_code: input.currency_code, marketplace_terms_accepted: input.policy_accepted } as Prisma.InputJsonObject;
    const listing = await this.prisma.$transaction(async (tx) => {
      const created = await tx.marketplaceListings.create({ data: { canonical_id: `classified:${randomUUID()}`, seller_id: actorId, product_id: game.product_id, title: input.title, description: input.description, status: 'draft' } });
      await tx.marketplaceListingDetails.create({ data: { listing_id: created.id, game_id: game.product_id, rank: input.rank, level: input.level, region_code: input.region_code, features } });
      return created;
    });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'marketplace.listing.create', entitySchema: 'marketplace', entityType: 'listings', entityId: listing.id, outcome: 'success', requestId, correlationId });
    return listing;
  }

  async updateOwnListing(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const input = listingInput.partial().strict().parse(raw);
    if (!Object.keys(input).length) throw new BadRequestException('At least one field is required');
    if ((input.title && !isPlainListingText(input.title)) || (input.description && !isPlainListingText(input.description))) throw new BadRequestException('Listing content must be plain text');
    const current = await this.requireOwnedListing(id, actorId);
    if (!memberMayEditListing(current.status)) throw new ConflictException('Archived listings cannot be edited');
    const details = await this.prisma.marketplaceListingDetails.findUniqueOrThrow({ where: { listing_id: id }, select: { game_id: true, features: true } });
    const nextGameId = input.game_id ?? details.game_id;
    if (input.game_id) {
      const game = await this.prisma.gameGameDetails.findUnique({ where: { product_id: nextGameId }, select: { relatedProductId: { select: { status: true } } } });
      if (!game || game.relatedProductId.status !== 'published') throw new BadRequestException('Choose an available game');
    }
    const prior = details.features && typeof details.features === 'object' && !Array.isArray(details.features) ? details.features as Record<string, Prisma.JsonValue> : {};
    const features = { ...prior, ...input.features, ...(input.asking_price_minor ? { asking_price_minor: input.asking_price_minor } : {}), ...(input.currency_code ? { currency_code: input.currency_code } : {}), ...(input.policy_accepted !== undefined ? { marketplace_terms_accepted: input.policy_accepted } : {}) } as Prisma.InputJsonObject;
    await this.prisma.$transaction(async (tx) => {
      await tx.marketplaceListings.update({ where: { id, seller_id: actorId }, data: { ...(input.game_id ? { product_id: input.game_id } : {}), ...(input.title ? { title: input.title } : {}), ...(input.description ? { description: input.description } : {}), status: current.status === 'published' ? 'pending_review' : current.status === 'rejected' ? 'draft' : current.status, published_at: current.status === 'published' ? null : undefined, row_version: { increment: 1 } } });
      await tx.marketplaceListingDetails.update({ where: { listing_id: id }, data: { ...(input.game_id ? { game_id: input.game_id } : {}), ...(input.rank !== undefined ? { rank: input.rank } : {}), ...(input.level !== undefined ? { level: input.level } : {}), ...(input.region_code !== undefined ? { region_code: input.region_code } : {}), features } });
    });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'marketplace.listing.update', entitySchema: 'marketplace', entityType: 'listings', entityId: id, outcome: 'success', requestId, correlationId });
    return this.requireOwnedListing(id, actorId);
  }

  async setOwnListingStatus(id: string, status: 'pending_review' | 'unpublished' | 'archived', actorId: string, requestId?: string, correlationId?: string) {
    const current = await this.requireOwnedListing(id, actorId);
    if (status === 'pending_review' && current.status === 'rejected') throw new ConflictException('Rejected listings cannot be resubmitted without editing');
    const result = await this.prisma.marketplaceListings.update({ where: { id, seller_id: actorId }, data: { status, published_at: null, row_version: { increment: 1 } }, select: { id: true, status: true, updated_at: true } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'marketplace.listing.status', entitySchema: 'marketplace', entityType: 'listings', entityId: id, outcome: 'success', requestId, correlationId });
    return result;
  }

  async reportListing(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    uuid.parse(id);
    const input = reportInput.parse(raw);
    if (input.details && !isPlainListingText(input.details)) throw new BadRequestException('Report details must be plain text');
    const listing = await this.prisma.marketplaceListings.findFirst({ where: { id, status: 'published' }, select: { id: true, seller_id: true } });
    if (!listing || !memberOwnsListing(actorId, listing.seller_id)) throw new NotFoundException('Listing not found');
    if (listing.seller_id === actorId) throw new BadRequestException('You cannot report your own listing');
    const report = await this.prisma.marketplaceListingReports.create({ data: { listing_id: id, reporter_id: actorId, reason_code: input.reason_code, details: input.details } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'marketplace.listing.report', entitySchema: 'marketplace', entityType: 'listing_reports', entityId: report.id, outcome: 'success', requestId, correlationId });
    return { id: report.id, status: report.status };
  }

  async ownImages(id: string, actorId: string) {
    await this.requireOwnedListing(id, actorId);
    return this.prisma.marketplaceListingImages.findMany({ where: { listing_id: id }, orderBy: { sort_order: 'asc' }, select: { id: true, asset_id: true, sort_order: true, relatedAssetId: { select: { mime_type: true, scan_status: true, rights_status: true, visibility: true } } } });
  }

  async addOwnImage(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    await this.requireOwnedListing(id, actorId);
    const input = imageInput.parse(raw);
    const asset = await this.prisma.mediaAssets.findUnique({ where: { id: input.asset_id }, select: { scan_status: true, rights_status: true, mime_type: true, visibility: true } });
    if (!asset || asset.scan_status !== 'clean' || asset.rights_status !== 'approved' || asset.visibility !== 'public' || !asset.mime_type.startsWith('image/')) throw new BadRequestException('Only public, clean and approved image assets can be attached');
    const result = await this.prisma.marketplaceListingImages.create({ data: { listing_id: id, asset_id: input.asset_id, sort_order: input.sort_order } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'marketplace.listing_image.create', entitySchema: 'marketplace', entityType: 'listing_images', entityId: result.id, outcome: 'success', requestId, correlationId });
    return result;
  }

  async removeOwnImage(id: string, imageId: string, actorId: string, requestId?: string, correlationId?: string) {
    await this.requireOwnedListing(id, actorId);
    const result = await this.prisma.marketplaceListingImages.deleteMany({ where: { id: imageId, listing_id: id } });
    if (!result.count) throw new NotFoundException('Listing image not found');
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'marketplace.listing_image.remove', entitySchema: 'marketplace', entityType: 'listing_images', entityId: imageId, outcome: 'success', requestId, correlationId });
    return { removed: true };
  }

  async ownContacts(id: string, actorId: string) {
    await this.requireOwnedListing(id, actorId);
    const contacts = await this.prisma.marketplaceListingContacts.findMany({ where: { listing_id: id }, orderBy: { created_at: 'asc' }, select: { id: true, channel: true, active: true, verified_at: true, contact_ciphertext: true } });
    return contacts.map(({ contact_ciphertext, ...item }) => ({ ...item, value: this.decryptContact(contact_ciphertext) }));
  }

  async addOwnContact(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    await this.requireOwnedListing(id, actorId);
    const input = contactInput.parse(raw);
    if (input.channel === 'website' || input.channel === 'discord' || input.channel === 'telegram') {
      if (!isSafeExternalUrl(input.value)) throw new BadRequestException('Contact links must be safe HTTPS URLs');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(input.value)) throw new BadRequestException('Enter a valid email address');
    const crypto = this.requireContactCrypto();
    const result = await this.prisma.marketplaceListingContacts.create({ data: { listing_id: id, channel: input.channel, contact_ciphertext: new Uint8Array(crypto.encrypt(input.value)), active: true, verified_at: null }, select: { id: true, channel: true, active: true, verified_at: true } });
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'marketplace.listing_contact.create', entitySchema: 'marketplace', entityType: 'listing_contacts', entityId: result.id, outcome: 'success', requestId, correlationId });
    return result;
  }

  async deactivateOwnContact(id: string, contactId: string, actorId: string, requestId?: string, correlationId?: string) {
    await this.requireOwnedListing(id, actorId);
    const result = await this.prisma.marketplaceListingContacts.updateMany({ where: { id: contactId, listing_id: id }, data: { active: false, verified_at: null } });
    if (!result.count) throw new NotFoundException('Listing contact not found');
    await this.audit.record({ actorUserId: actorId, actorType: 'user', action: 'marketplace.listing_contact.deactivate', entitySchema: 'marketplace', entityType: 'listing_contacts', entityId: contactId, outcome: 'success', requestId, correlationId });
    return { active: false };
  }

  async adminListings(raw: unknown) {
    const query = pageSchema.parse(raw);
    const where: Prisma.MarketplaceListingsWhereInput = { ...(query.q ? { OR: [{ title: { contains: query.q, mode: 'insensitive' } }, { description: { contains: query.q, mode: 'insensitive' } }] } : {}) };
    const [total, data] = await this.prisma.$transaction([this.prisma.marketplaceListings.count({ where }), this.prisma.marketplaceListings.findMany({ where, orderBy: { created_at: 'desc' }, skip: (query.page - 1) * query.pageSize, take: query.pageSize, select: { id: true, title: true, status: true, seller_id: true, created_at: true, updated_at: true, _count: { select: { fromMarketplaceListingReportsListingId: true } } } })]);
    return { data, page: query.page, pageSize: query.pageSize, total };
  }

  async adminListingDetail(id: string) {
    uuid.parse(id);
    const listing = await this.prisma.marketplaceListings.findUnique({
      where: { id },
      include: {
        fromMarketplaceListingDetailsListingId: { include: { relatedGameId: { include: { relatedProductId: { select: { id: true, name: true, slug: true, status: true } } } } } },
        fromMarketplaceListingImagesListingId: { include: { relatedAssetId: { select: { id: true, mime_type: true, visibility: true, scan_status: true, rights_status: true } } } },
        fromMarketplaceListingContactsListingId: { select: { id: true, channel: true, active: true, verified_at: true } },
        fromMarketplaceListingReportsListingId: { select: { id: true, status: true, reason_code: true, created_at: true } },
      },
    });
    if (!listing) throw new NotFoundException('Listing not found');
    return listing;
  }

  async moderateListing(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const input = z.object({ status: z.enum(listingStatuses), reason: z.string().trim().max(500).optional() }).strict().parse(raw);
    const current = await this.prisma.marketplaceListings.findUnique({ where: { id }, select: { id: true, status: true, fromMarketplaceListingDetailsListingId: { select: { game_id: true, features: true } } } });
    if (!current) throw new NotFoundException('Listing not found');
    if (input.status === 'published' && !['pending_review', 'unpublished', 'draft', 'published'].includes(current.status)) throw new ConflictException('Listing must be submitted for review before publication');
    if (input.status === 'published' && current.fromMarketplaceListingDetailsListingId) {
      const details = current.fromMarketplaceListingDetailsListingId;
      const feature = listingFeatures(details.features);
      const contacts = await this.prisma.marketplaceListingContacts.count({ where: { listing_id: id, active: true, verified_at: { not: null } } });
      const blocker = publicationBlocker({ policyAccepted: (details.features as Record<string, unknown>).marketplace_terms_accepted === true, askingPrice: feature.asking_price_minor, currency: feature.currency_code, hasVerifiedContact: contacts > 0 });
      if (blocker === 'policy') throw new BadRequestException('Listing policy acceptance is required before publication');
      if (blocker === 'price') throw new BadRequestException('Published listing requires a valid asking price and currency');
      if (blocker === 'contact') throw new BadRequestException('At least one moderator-verified public contact channel is required');
    }
    const result = await this.prisma.marketplaceListings.update({ where: { id }, data: { status: input.status, published_at: input.status === 'published' ? new Date() : null, row_version: { increment: 1 } }, select: { id: true, status: true, published_at: true } });
    await this.audit.record({ actorUserId: actorId, actorType: 'admin', action: 'marketplace.listing.moderate', entitySchema: 'marketplace', entityType: 'listings', entityId: id, outcome: 'success', reason: input.reason, requestId, correlationId });
    return result;
  }

  async adminReports(raw: unknown) {
    const query = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25), status: z.enum(['open', 'reviewing', 'resolved', 'dismissed']).optional() }).parse(raw);
    const where = query.status ? { status: query.status } : {};
    const [total, data] = await this.prisma.$transaction([this.prisma.marketplaceListingReports.count({ where }), this.prisma.marketplaceListingReports.findMany({ where, orderBy: { created_at: 'desc' }, skip: (query.page - 1) * query.pageSize, take: query.pageSize, select: { id: true, listing_id: true, reporter_id: true, reason_code: true, details: true, status: true, created_at: true } })]);
    return { data, page: query.page, pageSize: query.pageSize, total };
  }

  async resolveReport(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const input = z.object({ status: z.enum(['reviewing', 'resolved', 'dismissed']) }).strict().parse(raw);
    const result = await this.prisma.marketplaceListingReports.update({ where: { id }, data: { status: input.status, resolved_by: actorId, resolved_at: input.status === 'resolved' || input.status === 'dismissed' ? new Date() : null }, select: { id: true, status: true, resolved_at: true } });
    await this.audit.record({ actorUserId: actorId, actorType: 'admin', action: 'marketplace.listing_report.resolve', entitySchema: 'marketplace', entityType: 'listing_reports', entityId: id, outcome: 'success', requestId, correlationId });
    return result;
  }

  async verifyContact(id: string, actorId: string, requestId?: string, correlationId?: string) {
    const result = await this.prisma.marketplaceListingContacts.updateMany({ where: { id, active: true }, data: { verified_at: new Date() } });
    if (!result.count) throw new NotFoundException('Active contact not found');
    await this.audit.record({ actorUserId: actorId, actorType: 'admin', action: 'marketplace.listing_contact.verify', entitySchema: 'marketplace', entityType: 'listing_contacts', entityId: id, outcome: 'success', reason: 'Manual channel verification completed', requestId, correlationId });
    return { verified: true };
  }

  async adminContact(id: string, actorId: string, requestId?: string, correlationId?: string) {
    const contact = await this.prisma.marketplaceListingContacts.findUnique({ where: { id }, select: { id: true, listing_id: true, channel: true, active: true, verified_at: true, contact_ciphertext: true } });
    if (!contact) throw new NotFoundException('Listing contact not found');
    const value = this.decryptContact(contact.contact_ciphertext);
    await this.audit.record({ actorUserId: actorId, actorType: 'admin', action: 'marketplace.listing_contact.read', entitySchema: 'marketplace', entityType: 'listing_contacts', entityId: id, outcome: 'success', requestId, correlationId });
    return { id: contact.id, listing_id: contact.listing_id, channel: contact.channel, active: contact.active, verified_at: contact.verified_at, value };
  }

  async gearCategories() { return this.prisma.masterCategories.findMany({ where: { active: true, fromCatalogProductCategoriesCategoryId: { some: { relatedProductId: { product_type: 'gear', status: 'published' } } } }, orderBy: [{ sort_order: 'asc' }, { name: 'asc' }], select: { id: true, code: true, name: true, slug: true, sort_order: true } }); }
  async gearBrands() { return this.prisma.masterBrands.findMany({ where: { status: 'active', fromCatalogProductsBrandId: { some: { product_type: 'gear', status: 'published' } } }, orderBy: { name: 'asc' }, select: { id: true, code: true, name: true } }); }

  async gear(raw: unknown) {
    const query = gearPageSchema.parse(raw);
    const where: Prisma.CatalogProductsWhereInput = { product_type: 'gear', status: 'published', published_at: { not: null }, fromMarketplaceGearDetailsProductId: { isNot: null }, relatedMarketId: { active: true }, ...(query.category_id ? { fromCatalogProductCategoriesProductId: { some: { category_id: query.category_id } } } : {}), ...(query.q ? { OR: [{ name: { contains: query.q, mode: 'insensitive' } }, { description: { contains: query.q, mode: 'insensitive' } }] } : {}), ...(query.brand_id ? { brand_id: query.brand_id } : {}) };
    const [total, data] = await this.prisma.$transaction([this.prisma.catalogProducts.count({ where }), this.prisma.catalogProducts.findMany({ where, orderBy: query.sort === 'name' ? { name: 'asc' } : { created_at: 'desc' }, skip: (query.page - 1) * query.pageSize, take: query.pageSize, select: { id: true, slug: true, name: true, description: true, brand_id: true, fromMarketplaceGearDetailsProductId: { select: { specifications: true, warranty_months: true, relatedManufacturerBrandId: { select: { id: true, name: true } } } }, fromCatalogProductImagesProductId: { where: { relatedAssetId: { scan_status: 'clean', rights_status: 'approved', visibility: 'public' } }, orderBy: { sort_order: 'asc' }, select: { sort_order: true, is_primary: true, alt_text: true, relatedAssetId: { select: { id: true, storage_key: true, mime_type: true } } } }, fromMarketplaceAffiliateOffersProductId: { where: { status: 'active', relatedProgramId: { status: 'active' }, valid_from: { lte: new Date() }, OR: [{ valid_until: null }, { valid_until: { gt: new Date() } }] }, select: { id: true, valid_from: true, valid_until: true, relatedProgramId: { select: { code: true, name: true, network: true } } } }, fromCatalogProductVariantsProductId: { where: { status: 'active' }, orderBy: { sort_order: 'asc' }, select: { id: true, sku: true, name: true, fromCatalogPricesVariantId: { where: { effective_from: { lte: new Date() }, OR: [{ effective_until: null }, { effective_until: { gt: new Date() } }] }, orderBy: { effective_from: 'desc' }, take: 1, select: { currency_code: true, retail_minor: true } } } } } })]);
    return { data: data.map((item) => ({ ...item, fromMarketplaceGearDetailsProductId: item.fromMarketplaceGearDetailsProductId ? { ...item.fromMarketplaceGearDetailsProductId, specifications: safeSpecifications(item.fromMarketplaceGearDetailsProductId.specifications) } : null, prices: item.fromCatalogProductVariantsProductId.flatMap((variant) => variant.fromCatalogPricesVariantId.map((price) => ({ variant_id: variant.id, variant: variant.name, currency_code: price.currency_code, retail_minor: price.retail_minor.toString() }))), affiliate_offers: item.fromMarketplaceAffiliateOffersProductId, fromCatalogProductVariantsProductId: undefined, fromMarketplaceAffiliateOffersProductId: undefined })), page: query.page, pageSize: query.pageSize, total };
  }

  async gearDetail(id: string) {
    const [product, variants] = await Promise.all([this.gearById(id), this.prisma.catalogProductVariants.findMany({ where: { product_id: id, status: 'active' }, orderBy: { sort_order: 'asc' }, select: { id: true, name: true, fromCatalogPricesVariantId: { where: { effective_from: { lte: new Date() }, OR: [{ effective_until: null }, { effective_until: { gt: new Date() } }] }, orderBy: { effective_from: 'desc' }, take: 1, select: { currency_code: true, retail_minor: true } } } })]);
    return { ...product, fromMarketplaceGearDetailsProductId: product.fromMarketplaceGearDetailsProductId ? { ...product.fromMarketplaceGearDetailsProductId, specifications: safeSpecifications(product.fromMarketplaceGearDetailsProductId.specifications) } : null, prices: variants.flatMap((variant) => variant.fromCatalogPricesVariantId.map((price) => ({ variant_id: variant.id, variant: variant.name, currency_code: price.currency_code, retail_minor: price.retail_minor.toString() }))) };
  }
  async gearOffers(productId: string) {
    uuid.parse(productId);
    const product = await this.prisma.catalogProducts.findFirst({ where: { id: productId, product_type: 'gear', status: 'published', published_at: { not: null } }, select: { id: true } });
    if (!product) throw new NotFoundException('Gear product not found');
    return this.prisma.marketplaceAffiliateOffers.findMany({ where: { product_id: productId, status: 'active', relatedProgramId: { status: 'active' }, valid_from: { lte: new Date() }, OR: [{ valid_until: null }, { valid_until: { gt: new Date() } }] }, orderBy: { valid_from: 'desc' }, select: { id: true, valid_from: true, valid_until: true, relatedProgramId: { select: { code: true, name: true, network: true } } } });
  }
  async featuredGear() {
    const results = await this.gear({ page: 1, pageSize: 100, sort: 'newest' });
    return { data: results.data.filter((item) => item.fromMarketplaceGearDetailsProductId?.specifications && typeof item.fromMarketplaceGearDetailsProductId.specifications === 'object' && (item.fromMarketplaceGearDetailsProductId.specifications as Record<string, unknown>).featured === true).slice(0, 24) };
  }

  private async gearById(id: string) {
    uuid.parse(id);
    const result = await this.prisma.catalogProducts.findFirst({ where: { id, product_type: 'gear', status: 'published', published_at: { not: null }, relatedMarketId: { active: true } }, select: { id: true, slug: true, name: true, description: true, brand_id: true, fromMarketplaceGearDetailsProductId: { select: { specifications: true, warranty_months: true, relatedManufacturerBrandId: { select: { id: true, name: true } } } }, fromCatalogProductCategoriesProductId: { select: { relatedCategoryId: { select: { id: true, name: true, slug: true } } } }, fromCatalogProductImagesProductId: { where: { relatedAssetId: { scan_status: 'clean', rights_status: 'approved', visibility: 'public' } }, orderBy: { sort_order: 'asc' }, select: { sort_order: true, is_primary: true, alt_text: true, relatedAssetId: { select: { id: true, storage_key: true, mime_type: true } } } }, fromMarketplaceAffiliateOffersProductId: { where: { status: 'active', relatedProgramId: { status: 'active' }, valid_from: { lte: new Date() }, OR: [{ valid_until: null }, { valid_until: { gt: new Date() } }] }, select: { id: true, valid_from: true, valid_until: true, relatedProgramId: { select: { code: true, name: true, network: true } } } } } });
    if (!result || !result.fromMarketplaceGearDetailsProductId) throw new NotFoundException('Gear product not found');
    return result;
  }

  async createGear(raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const input = gearInput.parse(raw);
    const product = await this.catalog.createProduct({ canonical_id: `gear:${input.slug}`, market_id: input.market_id, brand_id: input.brand_id, product_type: 'gear', slug: input.slug, name: input.name, description: input.description, status: input.status }, actorId, requestId, correlationId);
    try {
      await this.prisma.marketplaceGearDetails.create({ data: { product_id: product.id, manufacturer_brand_id: input.manufacturer_brand_id, specifications: { ...input.specifications, featured: input.featured } as Prisma.InputJsonObject, warranty_months: input.warranty_months } });
    } catch (error) { await this.catalog.archiveProduct(product.id, actorId, requestId, correlationId); throw error; }
    await this.audit.record({ actorUserId: actorId, actorType: 'admin', action: 'marketplace.gear.create', entitySchema: 'marketplace', entityType: 'gear_details', entityId: product.id, outcome: 'success', requestId, correlationId });
    return this.adminGear(product.id);
  }

  async adminGearList(raw: unknown) {
    const query = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25), q: z.string().trim().max(120).optional(), status: z.enum(['draft', 'published', 'archived']).optional() }).strict().parse(raw);
    const where: Prisma.CatalogProductsWhereInput = { product_type: 'gear', fromMarketplaceGearDetailsProductId: { isNot: null }, ...(query.status ? { status: query.status } : {}), ...(query.q ? { OR: [{ name: { contains: query.q, mode: 'insensitive' } }, { slug: { contains: query.q, mode: 'insensitive' } }] } : {}) };
    const [total, data] = await Promise.all([this.prisma.catalogProducts.count({ where }), this.prisma.catalogProducts.findMany({ where, orderBy: { updated_at: 'desc' }, skip: (query.page - 1) * query.pageSize, take: query.pageSize, select: { id: true, slug: true, name: true, status: true, updated_at: true, fromMarketplaceGearDetailsProductId: { select: { manufacturer_brand_id: true, warranty_months: true } } } })]);
    return { data, page: query.page, pageSize: query.pageSize, total };
  }

  async adminGear(id: string) {
    const result = await this.prisma.catalogProducts.findFirst({ where: { id, product_type: 'gear' }, include: { fromMarketplaceGearDetailsProductId: true, fromCatalogProductVariantsProductId: { include: { fromCatalogPricesVariantId: { orderBy: { effective_from: 'desc' }, take: 1 } } }, fromCatalogProductImagesProductId: true, fromCatalogProductCategoriesProductId: true } });
    if (!result) throw new NotFoundException('Gear product not found');
    return result;
  }

  async updateGear(id: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const input = gearInput.partial().strict().parse(raw);
    const current = await this.adminGear(id);
    await this.prisma.$transaction(async (tx) => {
      await tx.catalogProducts.update({ where: { id }, data: { ...(input.market_id ? { market_id: input.market_id } : {}), ...(input.brand_id ? { brand_id: input.brand_id } : {}), ...(input.slug ? { slug: input.slug } : {}), ...(input.name ? { name: input.name } : {}), ...(input.description !== undefined ? { description: input.description } : {}), ...(input.status ? { status: input.status, published_at: input.status === 'published' ? new Date() : null } : {}) } });
      await tx.marketplaceGearDetails.update({ where: { product_id: id }, data: { ...(input.manufacturer_brand_id !== undefined ? { manufacturer_brand_id: input.manufacturer_brand_id } : {}), ...(input.warranty_months !== undefined ? { warranty_months: input.warranty_months } : {}), ...((input.specifications || input.featured !== undefined) ? { specifications: { ...(current.fromMarketplaceGearDetailsProductId?.specifications as Record<string, unknown> ?? {}), ...input.specifications, ...(input.featured !== undefined ? { featured: input.featured } : {}) } as Prisma.InputJsonObject } : {}) } });
    });
    await this.audit.record({ actorUserId: actorId, actorType: 'admin', action: 'marketplace.gear.update', entitySchema: 'marketplace', entityType: 'gear_details', entityId: id, outcome: 'success', requestId, correlationId });
    return this.adminGear(id);
  }

  async addGearOffer(productId: string, raw: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const input = affiliateInput.parse(raw);
    if (!isSafeExternalUrl(input.destination_url)) throw new BadRequestException('Affiliate URL must be a safe HTTPS destination');
    if (input.valid_until && new Date(input.valid_until) <= new Date(input.valid_from)) throw new BadRequestException('Offer end must follow start');
    const [product, program] = await Promise.all([this.prisma.catalogProducts.findFirst({ where: { id: productId, product_type: 'gear' }, select: { id: true } }), this.prisma.marketplaceAffiliatePrograms.findUnique({ where: { id: input.program_id }, select: { id: true, status: true } })]);
    if (!product || !program) throw new NotFoundException('Gear product or affiliate program not found');
    if (input.status === 'active' && program.status !== 'active') throw new BadRequestException('Affiliate program must be active first');
    const offer = await this.prisma.marketplaceAffiliateOffers.create({ data: { program_id: input.program_id, product_id: productId, destination_url: input.destination_url, commission_rate: input.commission_rate ? new Prisma.Decimal(input.commission_rate) : undefined, valid_from: new Date(input.valid_from), valid_until: input.valid_until ? new Date(input.valid_until) : undefined, status: input.status }, select: { id: true, product_id: true, program_id: true, status: true, valid_from: true, valid_until: true } });
    await this.audit.record({ actorUserId: actorId, actorType: 'admin', action: 'marketplace.gear_offer.create', entitySchema: 'marketplace', entityType: 'affiliate_offers', entityId: offer.id, outcome: 'success', requestId, correlationId });
    return offer;
  }

  async affiliateRedirect(productId: string, id: string, referrer?: string) {
    uuid.parse(id);
    const offer = await this.prisma.marketplaceAffiliateOffers.findFirst({ where: { id, product_id: productId, status: 'active', relatedProgramId: { status: 'active' }, relatedProductId: { product_type: 'gear', status: 'published' }, valid_from: { lte: new Date() }, OR: [{ valid_until: null }, { valid_until: { gt: new Date() } }] }, select: { id: true, destination_url: true } });
    if (!offer || !isSafeExternalUrl(offer.destination_url)) throw new NotFoundException('Active affiliate offer not found');
    await this.prisma.marketplaceAffiliateClicks.create({ data: { offer_id: offer.id, referrer_host: affiliateClickReferrerHost(referrer) } });
    return offer.destination_url;
  }

  async affiliateReport(raw: unknown) {
    const query = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25) }).parse(raw);
    const where = { relatedProductId: { product_type: 'gear' } };
    const [total, offers] = await Promise.all([this.prisma.marketplaceAffiliateOffers.count({ where }), this.prisma.marketplaceAffiliateOffers.findMany({ where, orderBy: { created_at: 'desc' }, skip: (query.page - 1) * query.pageSize, take: query.pageSize, select: { id: true, status: true, relatedProductId: { select: { name: true } }, _count: { select: { fromMarketplaceAffiliateClicksOfferId: true } }, fromMarketplaceAffiliateConversionsOfferId: { where: { verified_at: { not: null } }, select: { commission_minor: true, currency_code: true } } } })]);
    return { data: offers.map((offer) => ({ id: offer.id, product_name: offer.relatedProductId.name, status: offer.status, clicks: offer._count.fromMarketplaceAffiliateClicksOfferId, verified_conversions: offer.fromMarketplaceAffiliateConversionsOfferId.length, verified_commissions: summarizeVerifiedCommissions(offer.fromMarketplaceAffiliateConversionsOfferId) })), page: query.page, pageSize: query.pageSize, total };
  }

  private async requireOwnedListing(id: string, actorId: string) {
    uuid.parse(id);
    const listing = await this.prisma.marketplaceListings.findFirst({ where: { id, seller_id: actorId }, select: { id: true, seller_id: true, status: true, row_version: true } });
    if (!listing) throw new NotFoundException('Listing not found');
    return listing;
  }

  private requireContactCrypto() {
    if (!this.contactCrypto) throw new ServiceUnavailableException('Contact management is disabled until a separate marketplace contact encryption key is configured');
    return this.contactCrypto;
  }

  private decryptContact(value: Uint8Array) {
    return this.requireContactCrypto().decrypt(Buffer.from(value));
  }
}
