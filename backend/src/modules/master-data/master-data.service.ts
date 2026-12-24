import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';

const resourceNames = ['brands', 'brand-types', 'brand-type-links', 'categories', 'category-types', 'countries', 'currencies', 'languages', 'units', 'tags'] as const;
export type MasterResource = typeof resourceNames[number];
const uuid = z.string().uuid();
const schemas: Record<Exclude<MasterResource, 'brand-type-links'>, z.ZodTypeAny> = {
  brands: z.object({ code: z.string().trim().min(1).max(60), name: z.string().trim().min(1).max(160), parent_brand_id: uuid.optional(), logo_asset_id: uuid.optional(), status: z.enum(['active', 'inactive']).default('active') }),
  'brand-types': z.object({ code: z.string().trim().min(1).max(60), name: z.string().trim().min(1).max(160), description: z.string().max(500).optional() }),
  categories: z.object({ category_type_id: uuid, parent_id: uuid.optional(), code: z.string().min(1).max(60), name: z.string().min(1).max(160), slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u).max(180), sort_order: z.number().int().min(0).max(100000).default(0), active: z.boolean().default(true) }),
  'category-types': z.object({ code: z.string().min(1).max(60), name: z.string().min(1).max(160), description: z.string().max(500).optional() }),
  countries: z.object({ code: z.string().regex(/^[A-Z]{2}$/u), name: z.string().min(1).max(160), active: z.boolean().default(true) }),
  currencies: z.object({ code: z.string().regex(/^[A-Z]{3}$/u), name: z.string().min(1).max(160), minor_unit: z.number().int().min(0).max(4), active: z.boolean().default(true) }),
  languages: z.object({ locale: z.string().min(2).max(35), name: z.string().min(1).max(120), native_name: z.string().min(1).max(120), active: z.boolean().default(true) }),
  units: z.object({ code: z.string().min(1).max(60), name: z.string().min(1).max(120), quantity_scale: z.number().int().min(0).max(6).default(0) }),
  tags: z.object({ slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u).max(180), label: z.string().min(1).max(120), tag_type: z.string().min(1).max(60).default('general') }),
};

@Injectable()
export class MasterDataService {
  constructor(private readonly prisma: PrismaService) {}

  private validate(resource: MasterResource, value: unknown) {
    if (resource === 'brand-type-links') {
      const result = z.object({ brand_id: uuid, brand_type_id: uuid }).safeParse(value);
      if (!result.success) throw new BadRequestException('Master data validation failed');
      return result.data;
    }
    const result = schemas[resource].safeParse(value);
    if (!result.success) throw new BadRequestException('Master data validation failed');
    return result.data;
  }

  private resource(value: string): MasterResource {
    if (!resourceNames.includes(value as MasterResource)) throw new BadRequestException('Unknown master data resource');
    return value as MasterResource;
  }

  async list(resourceName: string, page: number, pageSize: number) {
    const resource = this.resource(resourceName);
    const skip = (page - 1) * pageSize;
    const take = pageSize;
    switch (resource) {
      case 'brands': return this.page(this.prisma.masterBrands.findMany({ where: { status: 'active' }, skip, take, orderBy: { name: 'asc' } }), this.prisma.masterBrands.count({ where: { status: 'active' } }), page, pageSize);
      case 'brand-types': return this.page(this.prisma.masterBrandTypes.findMany({ skip, take, orderBy: { name: 'asc' } }), this.prisma.masterBrandTypes.count(), page, pageSize);
      case 'brand-type-links': return this.page(this.prisma.masterBrandTypeLinks.findMany({ skip, take }), this.prisma.masterBrandTypeLinks.count(), page, pageSize);
      case 'categories': return this.page(this.prisma.masterCategories.findMany({ where: { active: true }, skip, take, orderBy: [{ sort_order: 'asc' }, { name: 'asc' }] }), this.prisma.masterCategories.count({ where: { active: true } }), page, pageSize);
      case 'category-types': return this.page(this.prisma.masterCategoryTypes.findMany({ skip, take, orderBy: { name: 'asc' } }), this.prisma.masterCategoryTypes.count(), page, pageSize);
      case 'countries': return this.page(this.prisma.masterCountries.findMany({ where: { active: true }, skip, take, orderBy: { name: 'asc' } }), this.prisma.masterCountries.count({ where: { active: true } }), page, pageSize);
      case 'currencies': return this.page(this.prisma.masterCurrencies.findMany({ where: { active: true }, skip, take, orderBy: { code: 'asc' } }), this.prisma.masterCurrencies.count({ where: { active: true } }), page, pageSize);
      case 'languages': return this.page(this.prisma.masterLanguages.findMany({ where: { active: true }, skip, take, orderBy: { locale: 'asc' } }), this.prisma.masterLanguages.count({ where: { active: true } }), page, pageSize);
      case 'units': return this.page(this.prisma.masterUnits.findMany({ skip, take, orderBy: { code: 'asc' } }), this.prisma.masterUnits.count(), page, pageSize);
      case 'tags': return this.page(this.prisma.masterTags.findMany({ skip, take, orderBy: { slug: 'asc' } }), this.prisma.masterTags.count(), page, pageSize);
    }
  }

  private async page<T>(rows: Promise<T[]>, total: Promise<number>, page: number, pageSize: number) {
    const [data, count] = await Promise.all([rows, total]);
    return { data, total: count, page, pageSize };
  }

  async create(resourceName: string, input: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const resource = this.resource(resourceName);
    const data = this.validate(resource, input);
    return this.prisma.$transaction(async (tx) => {
      let row: { id?: string; brand_id?: string; brand_type_id?: string };
      switch (resource) {
        case 'brands': row = await tx.masterBrands.create({ data }); break;
        case 'brand-types': row = await tx.masterBrandTypes.create({ data }); break;
        case 'brand-type-links': row = await tx.masterBrandTypeLinks.create({ data }); break;
        case 'categories': row = await tx.masterCategories.create({ data }); break;
        case 'category-types': row = await tx.masterCategoryTypes.create({ data }); break;
        case 'countries': row = await tx.masterCountries.create({ data }); break;
        case 'currencies': row = await tx.masterCurrencies.create({ data }); break;
        case 'languages': row = await tx.masterLanguages.create({ data }); break;
        case 'units': row = await tx.masterUnits.create({ data }); break;
        case 'tags': row = await tx.masterTags.create({ data }); break;
      }
      const audit = await tx.auditEvents.create({ data: { actor_user_id: actorId, actor_type: 'admin', action: `master.${resource}.create`, entity_schema: 'master', entity_type: resource, entity_id: row.id ?? `${row.brand_id}:${row.brand_type_id}`, outcome: 'success', request_id: requestId, correlation_id: correlationId, role_snapshot: [] } });
      await tx.auditEventChanges.create({ data: { event_id: audit.id, field_name: 'record', after_redacted: data, redaction_class: 'master_data' } });
      return row;
    });
  }

  async update(resourceName: string, id: string, input: unknown, actorId: string, requestId?: string, correlationId?: string) {
    const resource = this.resource(resourceName);
    if (resource === 'brand-type-links') throw new BadRequestException('Composite links are immutable; remove and create the relationship');
    const data = this.validate(resource, input);
    return this.prisma.$transaction(async (tx) => {
      let before: object | null;
      let row: { id?: string };
      switch (resource) {
        case 'brands': before = await tx.masterBrands.findUnique({ where: { id } }); row = await tx.masterBrands.update({ where: { id }, data }); break;
        case 'brand-types': before = await tx.masterBrandTypes.findUnique({ where: { id } }); row = await tx.masterBrandTypes.update({ where: { id }, data }); break;
        case 'categories': before = await tx.masterCategories.findUnique({ where: { id } }); row = await tx.masterCategories.update({ where: { id }, data }); break;
        case 'category-types': before = await tx.masterCategoryTypes.findUnique({ where: { id } }); row = await tx.masterCategoryTypes.update({ where: { id }, data }); break;
        case 'countries': before = await tx.masterCountries.findUnique({ where: { id } }); row = await tx.masterCountries.update({ where: { id }, data }); break;
        case 'currencies': before = await tx.masterCurrencies.findUnique({ where: { id } }); row = await tx.masterCurrencies.update({ where: { id }, data }); break;
        case 'languages': before = await tx.masterLanguages.findUnique({ where: { id } }); row = await tx.masterLanguages.update({ where: { id }, data }); break;
        case 'units': before = await tx.masterUnits.findUnique({ where: { id } }); row = await tx.masterUnits.update({ where: { id }, data }); break;
        case 'tags': before = await tx.masterTags.findUnique({ where: { id } }); row = await tx.masterTags.update({ where: { id }, data }); break;
      }
      if (!before) throw new NotFoundException();
      const audit = await tx.auditEvents.create({ data: { actor_user_id: actorId, actor_type: 'admin', action: `master.${resource}.update`, entity_schema: 'master', entity_type: resource, entity_id: row.id ?? id, outcome: 'success', request_id: requestId, correlation_id: correlationId, role_snapshot: [] } });
      await tx.auditEventChanges.create({ data: { event_id: audit.id, field_name: 'record', before_redacted: before, after_redacted: row, redaction_class: 'master_data' } });
      return row;
    });
  }

  async archive(resourceName: string, id: string, actorId: string, requestId?: string, correlationId?: string) {
    const resource = this.resource(resourceName);
    if (resource === 'brand-type-links') {
      const [brandId, typeId] = id.split('~');
      if (!brandId || !typeId) throw new BadRequestException('Expected composite id');
      return this.prisma.$transaction(async (tx) => {
        const result = await tx.masterBrandTypeLinks.deleteMany({ where: { brand_id: brandId, brand_type_id: typeId } });
        if (!result.count) throw new NotFoundException();
        await tx.auditEvents.create({ data: { actor_user_id: actorId, actor_type: 'admin', action: 'master.brand-type-links.delete', entity_schema: 'master', entity_type: resource, entity_id: id, outcome: 'success', request_id: requestId, correlation_id: correlationId, role_snapshot: [] } });
        return { archived: true };
      });
    }
    return this.prisma.$transaction(async (tx) => {
      let row: { id: string } | null = null;
      let dependencyCount: number;
      if (resource === 'brands') { row = await tx.masterBrands.findUnique({ where: { id }, select: { id: true } }); if (row) row = await tx.masterBrands.update({ where: { id }, data: { status: 'inactive' }, select: { id: true } }); }
      else if (resource === 'categories') { row = await tx.masterCategories.findUnique({ where: { id }, select: { id: true } }); if (row) row = await tx.masterCategories.update({ where: { id }, data: { active: false }, select: { id: true } }); }
      else if (resource === 'countries') { row = await tx.masterCountries.findUnique({ where: { id }, select: { id: true } }); if (row) row = await tx.masterCountries.update({ where: { id }, data: { active: false }, select: { id: true } }); }
      else if (resource === 'currencies') { row = await tx.masterCurrencies.findUnique({ where: { id }, select: { id: true } }); if (row) row = await tx.masterCurrencies.update({ where: { id }, data: { active: false }, select: { id: true } }); }
      else if (resource === 'languages') { row = await tx.masterLanguages.findUnique({ where: { id }, select: { id: true } }); if (row) row = await tx.masterLanguages.update({ where: { id }, data: { active: false }, select: { id: true } }); }
      else if (resource === 'brand-types') { dependencyCount = await tx.masterBrandTypeLinks.count({ where: { brand_type_id: id } }); if (dependencyCount) throw new ConflictException('Brand type is referenced and cannot be deleted'); row = await tx.masterBrandTypes.delete({ where: { id }, select: { id: true } }); }
      else if (resource === 'category-types') { dependencyCount = await tx.masterCategories.count({ where: { category_type_id: id } }); if (dependencyCount) throw new ConflictException('Category type is referenced and cannot be deleted'); row = await tx.masterCategoryTypes.delete({ where: { id }, select: { id: true } }); }
      else if (resource === 'units') { dependencyCount = await tx.catalogProductVariants.count({ where: { unit_id: id } }); if (dependencyCount) throw new ConflictException('Unit is referenced and cannot be deleted'); row = await tx.masterUnits.delete({ where: { id }, select: { id: true } }); }
      else if (resource === 'tags') { dependencyCount = await tx.catalogProductTags.count({ where: { tag_id: id } }); if (dependencyCount) throw new ConflictException('Tag is referenced and cannot be deleted'); row = await tx.masterTags.delete({ where: { id }, select: { id: true } }); }
      if (!row) throw new NotFoundException();
      await tx.auditEvents.create({ data: { actor_user_id: actorId, actor_type: 'admin', action: `master.${resource}.archive`, entity_schema: 'master', entity_type: resource, entity_id: id, outcome: 'success', request_id: requestId, correlation_id: correlationId, role_snapshot: [] } });
      return { archived: true, id };
    });
  }
}
