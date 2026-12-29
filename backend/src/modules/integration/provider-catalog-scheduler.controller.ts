import { Body, Controller, Get, Header, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { catalogSyncEdit, catalogSyncRequest, ProviderCatalogScheduler } from './provider-catalog-scheduler.js';

const provider = z.enum(['rexzy', 'ads4u', 'byshop']);
type Provider = z.infer<typeof provider>;
type Actor = { user: { id: string }; requestId?: string; correlationId?: string };

@Controller({ path: 'admin/providers', version: '1' })
@UseGuards(SessionAuthGuard, PermissionGuard)
@RequirePermissions('catalog.manage')
export class ProviderCatalogSchedulerController {
  constructor(private readonly scheduler: ProviderCatalogScheduler) {}

  @Get(':code/catalog-sync') @Header('Cache-Control', 'private, no-store')
  status(@Param('code', new ZodValidationPipe(provider)) code: Provider) {
    return this.scheduler.status(code);
  }

  @Patch(':code/catalog-sync') @Header('Cache-Control', 'private, no-store')
  configure(@Param('code', new ZodValidationPipe(provider)) code: Provider,
    @Body(new ZodValidationPipe(catalogSyncEdit)) body: z.infer<typeof catalogSyncEdit>, @Req() actor: Actor) {
    return this.scheduler.change(code, body, actor);
  }

  @Post(':code/catalog-sync') @Header('Cache-Control', 'private, no-store')
  request(@Param('code', new ZodValidationPipe(provider)) code: Provider,
    @Body(new ZodValidationPipe(catalogSyncRequest)) body: z.infer<typeof catalogSyncRequest>, @Req() actor: Actor) {
    return this.scheduler.change(code, body, actor);
  }
}
