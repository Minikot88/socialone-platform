import { Module } from '@nestjs/common';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { CatalogModule } from '../catalog/catalog.module.js';
import { DigitalController } from './digital.controller.js';
import { DigitalService } from './digital.service.js';

@Module({ imports: [AccessControlModule, AuditModule, AuthModule, CatalogModule], controllers: [DigitalController], providers: [DigitalService] })
export class DigitalModule {}
