import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { CatalogModule } from '../catalog/catalog.module.js';
import { SocialController } from './social.controller.js';
import { SocialService } from './social.service.js';

@Module({ imports: [AuditModule, AuthModule, AccessControlModule, CatalogModule], controllers: [SocialController], providers: [SocialService] })
export class SocialModule {}
