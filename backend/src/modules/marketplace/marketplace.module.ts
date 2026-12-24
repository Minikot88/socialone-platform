import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module.js';
import { CatalogModule } from '../catalog/catalog.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { MarketplaceController } from './marketplace.controller.js';
import { MarketplaceService } from './marketplace.service.js';

@Module({ imports: [AuditModule, CatalogModule, AuthModule, AccessControlModule], controllers: [MarketplaceController], providers: [MarketplaceService] })
export class MarketplaceModule {}
