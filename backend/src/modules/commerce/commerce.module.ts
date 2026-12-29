import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { FinanceModule } from '../finance/finance.module.js';
import { NotificationModule } from '../notification/notification.module.js';
import { ContentModule } from '../content/content.module.js';
import { CommerceController } from './commerce.controller.js';
import { CommerceService } from './commerce.service.js';

@Module({ imports: [AuthModule, AuditModule, AccessControlModule, FinanceModule, NotificationModule, ContentModule], controllers: [CommerceController], providers: [CommerceService], exports: [CommerceService] })
export class CommerceModule {}
