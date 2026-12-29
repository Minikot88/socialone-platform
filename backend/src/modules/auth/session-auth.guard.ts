import { Injectable, UnauthorizedException, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { AuthService } from './auth.service.js';

type RequestContext = { headers: { cookie?: string | string[] }; user?: { id: string; email: string; sessionId: string } };

function sessionToken(header: string | string[] | undefined): string | undefined {
  if (typeof header !== 'string') return undefined;
  const value = header.split(';').map((part) => part.trim()).find((part) => part.startsWith('session='))?.slice(8);
  if (!value) return undefined;
  try { return decodeURIComponent(value); }
  catch { return undefined; }
}

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestContext>();
    const token = sessionToken(request.headers.cookie);
    if (!token) throw new UnauthorizedException();
    request.user = await this.auth.authenticate(token);
    return true;
  }
}
