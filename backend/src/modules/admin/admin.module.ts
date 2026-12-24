import { Module } from '@nestjs/common';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { AdminController } from './admin.controller.js';

@Module({ imports: [AuthModule, AccessControlModule], controllers: [AdminController] })
export class AdminModule {}
