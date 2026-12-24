import { Module } from '@nestjs/common';
import { AuthorizationService } from './authorization.service.js';
import { PermissionGuard } from './permission.guard.js';

@Module({ providers: [AuthorizationService, PermissionGuard], exports: [AuthorizationService, PermissionGuard] })
export class AccessControlModule {}
