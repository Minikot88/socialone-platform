import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { ContentController } from './content.controller.js';
import { ContentGovernanceController } from './content-governance.controller.js';
import { ContentGovernanceService } from './content-governance.service.js';
import { ContentService } from './content.service.js';

@Module({ imports: [AuthModule, AccessControlModule, AuditModule], controllers: [ContentController, ContentGovernanceController], providers: [ContentService, ContentGovernanceService], exports: [ContentService, ContentGovernanceService] })
export class ContentModule {}
