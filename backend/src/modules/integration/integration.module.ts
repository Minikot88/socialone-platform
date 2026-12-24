import { Module } from '@nestjs/common';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { IntegrationAdminController } from './integration-admin.controller.js';
import { IntegrationAdminService } from './integration-admin.service.js';

@Module({ imports: [AuthModule, AccessControlModule], controllers: [IntegrationAdminController], providers: [IntegrationAdminService] })
export class IntegrationModule {}
