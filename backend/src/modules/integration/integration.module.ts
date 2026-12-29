import { Module } from '@nestjs/common';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { StoredProviderMappingController } from './stored-provider-mapping.controller.js';
import { IntegrationAdminController } from './integration-admin.controller.js';
import { IntegrationAdminService } from './integration-admin.service.js';
import { ProviderCatalogScheduler } from './provider-catalog-scheduler.js';
import { ProviderCatalogSchedulerController } from './provider-catalog-scheduler.controller.js';

@Module({
  imports: [AuthModule, AccessControlModule, AuditModule],
  controllers: [IntegrationAdminController, StoredProviderMappingController, ProviderCatalogSchedulerController],
  providers: [IntegrationAdminService, ProviderCatalogScheduler],
})
export class IntegrationModule {}
