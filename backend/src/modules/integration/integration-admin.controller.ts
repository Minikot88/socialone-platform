import { Controller, Get, Header, Param, Query, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { ApiOkResponse, ApiParam } from '@nestjs/swagger';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { IntegrationAdminService } from './integration-admin.service.js';
import { catalogReadinessOpenApi } from './provider-catalog-readiness.openapi.js';

const pageSchema = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25) }).strict();
const previewSchema = z.object({
  system: z.enum(['game-topup', 'mobile-topup', 'cash-card']).default('game-topup'),
  q: z.string().trim().max(120).optional(),
  category: z.string().min(1).max(240).refine(value => !!value.trim() && !value.includes('\0')).optional(),
  compact: z.enum(['true', 'false']).default('false'),
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(10).default(10),
}).strict();
const catalogProviderSchema = z.enum(['rexzy', 'ads4u', 'byshop']);
const groupedCategoryProviders = z.enum(['ads4u', 'byshop']);
const variantPageSchema = z.object({
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(25).default(25),
}).strict();

@Controller({ path: 'admin/providers', version: '1' })
@UseGuards(SessionAuthGuard, PermissionGuard)
@RequirePermissions('catalog.manage')
export class IntegrationAdminController {
  constructor(private readonly providers: IntegrationAdminService) {}

  @Get() registry() { return this.providers.registry(); }
  @Get(':code/sync-runs') syncRuns(@Param('code') code: string, @Query(new ZodValidationPipe(pageSchema)) page: z.infer<typeof pageSchema>) { return this.providers.syncRuns(this.providers.validateCode(code), page); }
  @Get(':code/health') health(@Param('code') code: string) { return this.providers.health(this.providers.validateCode(code)); }
  @Get(':code/products') products(@Param('code') code: string, @Query(new ZodValidationPipe(pageSchema)) page: z.infer<typeof pageSchema>) { return this.providers.products(this.providers.validateCode(code), page); }
  @Get(':code/mappings') mappings(@Param('code') code: string, @Query(new ZodValidationPipe(pageSchema)) page: z.infer<typeof pageSchema>) { return this.providers.mappings(this.providers.validateCode(code), page); }
  @Get(':code/catalog-readiness') @Header('Cache-Control', 'private, no-store')
  @ApiParam({ name: 'code', schema: { type: 'string', enum: ['rexzy', 'ads4u', 'byshop'] } })
  @ApiOkResponse({ schema: catalogReadinessOpenApi })
  catalogReadiness(@Param('code', new ZodValidationPipe(catalogProviderSchema)) code: z.infer<typeof catalogProviderSchema>) {
    return this.providers.catalogReadiness(code);
  }
  @Get(':code/balances') @Header('Cache-Control', 'private, no-store') @RequirePermissions('catalog.manage', 'finance.payments.read') balances(@Param('code') code: string, @Query(new ZodValidationPipe(pageSchema)) page: z.infer<typeof pageSchema>) { return this.providers.balances(this.providers.validateCode(code), page); }
  @Get(':code/live-balance') @Header('Cache-Control', 'private, no-store') @RequirePermissions('catalog.manage', 'finance.payments.read') liveBalance(@Param('code', new ZodValidationPipe(catalogProviderSchema)) code: z.infer<typeof catalogProviderSchema>) { return this.providers.liveBalance(code); }
  @Get(':code/catalog-preview') @Header('Cache-Control', 'private, no-store')
  catalogPreview(@Param('code', new ZodValidationPipe(catalogProviderSchema)) code: z.infer<typeof catalogProviderSchema>, @Query(new ZodValidationPipe(previewSchema)) query: z.infer<typeof previewSchema>) {
    return this.providers.catalogPreview(code, query.system, { page: query.page, pageSize: query.pageSize }, query.q, query.category, query.compact === 'true');
  }
  @Get('rexzy/catalog-preview/:id/variants') @Header('Cache-Control', 'private, no-store')
  rexzyVariants(@Param('id', new ZodValidationPipe(z.string().uuid())) id: string,
    @Query(new ZodValidationPipe(variantPageSchema)) page: z.infer<typeof variantPageSchema>) {
    return this.providers.rexzyPreviewVariants(id, page);
  }
  @Get(':code/stored-categories') @Header('Cache-Control', 'private, no-store')
  categories(@Param('code', new ZodValidationPipe(groupedCategoryProviders)) code: z.infer<typeof groupedCategoryProviders>) {
    return this.providers.storedCategories(code);
  }
}
