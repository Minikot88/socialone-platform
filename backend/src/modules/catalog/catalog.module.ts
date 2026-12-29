import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { CatalogController } from './catalog.controller.js';
import { CatalogService } from './catalog.service.js';
import { PublicCatalogCache } from '../../infrastructure/cache/public-catalog-cache.js';

@Module({ imports: [AuthModule, AccessControlModule, AuditModule], controllers: [CatalogController], providers: [CatalogService, PublicCatalogCache], exports: [CatalogService] })
export class CatalogModule {}
