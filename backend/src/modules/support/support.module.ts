import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { NotificationModule } from '../notification/notification.module.js';
import { SupportController } from './support.controller.js';
import { SupportService } from './support.service.js';

@Module({ imports: [AuthModule, AccessControlModule, NotificationModule], controllers: [SupportController], providers: [SupportService], exports: [SupportService] })
export class SupportModule {}
