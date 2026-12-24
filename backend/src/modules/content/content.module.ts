import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { ContentController } from './content.controller.js';
import { ContentService } from './content.service.js';

@Module({ imports: [AuthModule, AccessControlModule, AuditModule], controllers: [ContentController], providers: [ContentService], exports: [ContentService] })
export class ContentModule {}
