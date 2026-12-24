import { Module } from '@nestjs/common';
import { AccessControlModule } from '../access-control/access-control.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { SystemController } from './system.controller.js';

@Module({ imports: [AuthModule, AccessControlModule], controllers: [SystemController] })
export class SystemModule {}
