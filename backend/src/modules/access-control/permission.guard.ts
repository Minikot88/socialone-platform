import { ForbiddenException, Injectable, UnauthorizedException, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REQUIRED_PERMISSIONS } from './permission.decorator.js';
import { AuthorizationService } from './authorization.service.js';

type AuthenticatedRequest = { user?: { id: string } };

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly authorization: AuthorizationService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<string[]>(REQUIRED_PERMISSIONS, [context.getHandler(), context.getClass()]) ?? [];
    if (!required.length) return true;
    const user = context.switchToHttp().getRequest<AuthenticatedRequest>().user;
    if (!user?.id) throw new UnauthorizedException();
    for (const permission of required) {
      if (!(await this.authorization.hasPermission(user.id, permission))) throw new ForbiddenException();
    }
    return true;
  }
}
