import { Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { IntegrationAdminService } from './integration-admin.service.js';

const pageSchema = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25) }).strict();
const previewSchema = z.object({ system: z.enum(['game-topup', 'mobile-topup', 'cash-card']).default('game-topup'), page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(10).default(10) }).strict();
const catalogProviderSchema = z.enum(['rexzy', 'ads4u', 'byshop']);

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
  @Get(':code/balances') @RequirePermissions('catalog.manage', 'finance.payments.read') balances(@Param('code') code: string, @Query(new ZodValidationPipe(pageSchema)) page: z.infer<typeof pageSchema>) { return this.providers.balances(this.providers.validateCode(code), page); }
  @Get(':code/live-balance') @RequirePermissions('catalog.manage', 'finance.payments.read') liveBalance(@Param('code', new ZodValidationPipe(catalogProviderSchema)) code: z.infer<typeof catalogProviderSchema>) { return this.providers.liveBalance(code); }
  @Get(':code/catalog-preview') catalogPreview(@Param('code', new ZodValidationPipe(catalogProviderSchema)) code: z.infer<typeof catalogProviderSchema>, @Query(new ZodValidationPipe(previewSchema)) query: z.infer<typeof previewSchema>) { return this.providers.catalogPreview(code, query.system, { page: query.page, pageSize: query.pageSize }); }
  @Post(':code/catalog-sync') @RequirePermissions('catalog.manage') syncUnavailable() { return { available: false, reason: 'Provider catalog sync writes to Aiven and requires an approved data-change preview' }; }
}
