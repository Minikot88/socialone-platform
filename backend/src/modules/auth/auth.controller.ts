import { Body, Controller, Post, Req, Res, UseGuards } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { AuthService } from './auth.service.js';
import { MfaService } from './mfa.service.js';
import { OwnerBootstrapService } from './owner-bootstrap.service.js';
import { SessionAuthGuard } from './session-auth.guard.js';

const loginSchema = z.object({ identifier: z.string().trim().min(2).max(320), password: z.string().min(1).max(1024), rememberMe: z.boolean().default(false) });
const registerSchema = z.object({ username: z.string().trim().min(3).max(40).regex(/^[a-zA-Z0-9_.-]+$/u), email: z.string().email().max(320), password: z.string().min(12).max(1024), displayName: z.string().trim().min(1).max(120).optional() });
const emailSchema = z.object({ email: z.string().email().max(320) });
const tokenSchema = z.object({ token: z.string().min(32).max(128) });
const resetSchema = tokenSchema.extend({ password: z.string().min(12).max(1024) });
const mfaLoginSchema = z.object({ challengeToken: tokenSchema.shape.token, code: z.string().min(6).max(20) });
const mfaConfirmSchema = z.object({ methodId: z.string().uuid(), code: z.string().regex(/^\d{6}$/u) });
const mfaDisableSchema = z.object({ password: z.string().min(1).max(1024), code: z.string().min(6).max(20) });
const passwordChangeSchema = z.object({ currentPassword: z.string().min(1).max(1024), newPassword: z.string().min(12).max(1024) });
const ownerBootstrapSchema = z.object({ email: z.string().email().max(320), token: z.string().min(32).max(256) });
const inviteAcceptSchema = ownerBootstrapSchema;
const tokenFrom = (header: string | string[] | undefined) => typeof header === 'string' ? header.split(';').map((part) => part.trim()).find((part) => part.startsWith('session='))?.slice(8) : undefined;
type RequestContext = { ip: string; headers: { 'user-agent'?: string | string[]; cookie?: string | string[] } };
type ReplyContext = { header: (name: string, value: string | string[]) => ReplyContext; status: (code: number) => ReplyContext; send: (body?: unknown) => void };

@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(private readonly auth: AuthService, private readonly mfa: MfaService, private readonly ownerBootstrap: OwnerBootstrapService) {}

  private setSessionCookie(reply: ReplyContext, token: string, expiresAt: Date) {
    const csrf = randomBytes(32).toString('base64url');
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    const maxAge = Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000));
    reply.header('set-cookie', [
      `session=${encodeURIComponent(token)}; Max-Age=${maxAge}; Path=/; HttpOnly; SameSite=Lax${secure}`,
      `csrf_token=${csrf}; Max-Age=${maxAge}; Path=/; SameSite=Lax${secure}`,
    ]);
  }

  @Post('register')
  async register(@Body(new ZodValidationPipe(registerSchema)) body: z.infer<typeof registerSchema>, @Res() reply: ReplyContext) {
    await this.auth.register(body.username, body.email, body.password, body.displayName);
    return reply.status(202).send({ status: 'accepted', message: 'If the address is eligible, verification instructions will be sent.' });
  }

  @Post('owner-bootstrap')
  async bootstrapOwner(@Body(new ZodValidationPipe(ownerBootstrapSchema)) body: z.infer<typeof ownerBootstrapSchema>, @Res() reply: ReplyContext) {
    await this.ownerBootstrap.bootstrap(body.email, body.token);
    return reply.status(204).send();
  }

  @Post('accept-invitation')
  async acceptInvitation(@Body(new ZodValidationPipe(inviteAcceptSchema)) body: z.infer<typeof inviteAcceptSchema>, @Res() reply: ReplyContext) {
    await this.auth.acceptInvitation(body.email, body.token);
    return reply.status(204).send();
  }

  @Post('verify-email')
  async verifyEmail(@Body(new ZodValidationPipe(tokenSchema)) body: z.infer<typeof tokenSchema>, @Res() reply: ReplyContext) {
    await this.auth.verifyEmail(body.token);
    return reply.status(204).send();
  }

  @Post('resend-verification')
  async resendVerification(@Body(new ZodValidationPipe(emailSchema)) body: z.infer<typeof emailSchema>, @Req() request: RequestContext, @Res() reply: ReplyContext) {
    await this.auth.resendVerification(body.email, request.ip);
    return reply.status(202).send({ status: 'accepted', message: 'If the address is eligible, verification instructions will be sent.' });
  }

  @Post('password-recovery')
  async requestPasswordReset(@Body(new ZodValidationPipe(emailSchema)) body: z.infer<typeof emailSchema>, @Req() request: RequestContext, @Res() reply: ReplyContext) {
    await this.auth.requestPasswordReset(body.email, request.ip);
    return reply.status(202).send({ status: 'accepted', message: 'If the address is eligible, recovery instructions will be sent.' });
  }

  @Post('password-reset')
  async resetPassword(@Body(new ZodValidationPipe(resetSchema)) body: z.infer<typeof resetSchema>, @Res() reply: ReplyContext) {
    await this.auth.resetPassword(body.token, body.password);
    return reply.status(204).send();
  }

  @Post('login')
  async login(@Body(new ZodValidationPipe(loginSchema)) body: z.infer<typeof loginSchema>, @Req() request: RequestContext, @Res() reply: ReplyContext) {
    const userAgent = request.headers['user-agent'];
    const result = await this.auth.login(body.identifier, body.password, { ip: request.ip, userAgent: typeof userAgent === 'string' ? userAgent : undefined }, body.rememberMe);
    if ('mfaRequired' in result) return reply.status(202).send({ mfaRequired: true, challengeToken: result.challengeToken });
    this.setSessionCookie(reply, result.token, result.expiresAt);
    return reply.status(200).send({ user: result.user, expiresAt: result.expiresAt.toISOString() });
  }

  @Post('mfa/login')
  async completeMfaLogin(@Body(new ZodValidationPipe(mfaLoginSchema)) body: z.infer<typeof mfaLoginSchema>, @Req() request: RequestContext, @Res() reply: ReplyContext) {
    const userAgent = request.headers['user-agent'];
    const result = await this.auth.completeMfaLogin(body.challengeToken, body.code, { ip: request.ip, userAgent: typeof userAgent === 'string' ? userAgent : undefined });
    this.setSessionCookie(reply, result.token, result.expiresAt);
    return reply.status(200).send({ user: result.user, expiresAt: result.expiresAt.toISOString() });
  }

  @Post('mfa/enroll')
  @UseGuards(SessionAuthGuard)
  async enrollMfa(@Req() request: RequestContext & { user: { id: string; email: string } }) {
    return this.mfa.enroll(request.user.id, request.user.email);
  }

  @Post('mfa/confirm')
  @UseGuards(SessionAuthGuard)
  async confirmMfa(@Req() request: RequestContext & { user: { id: string } }, @Body(new ZodValidationPipe(mfaConfirmSchema)) body: z.infer<typeof mfaConfirmSchema>) {
    const recoveryCodes = await this.mfa.confirmEnrollment(request.user.id, body.methodId, body.code);
    return { recoveryCodes };
  }

  @Post('mfa/disable')
  @UseGuards(SessionAuthGuard)
  async disableMfa(@Req() request: RequestContext & { user: { id: string } }, @Body(new ZodValidationPipe(mfaDisableSchema)) body: z.infer<typeof mfaDisableSchema>, @Res() reply: ReplyContext) {
    await this.auth.disableMfa(request.user.id, body.password, body.code);
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    return reply.header('set-cookie', [`session=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax${secure}`, `csrf_token=; Max-Age=0; Path=/; SameSite=Lax${secure}`]).status(204).send();
  }

  @Post('password-change')
  @UseGuards(SessionAuthGuard)
  async changePassword(@Req() request: RequestContext & { user: { id: string } }, @Body(new ZodValidationPipe(passwordChangeSchema)) body: z.infer<typeof passwordChangeSchema>, @Res() reply: ReplyContext) {
    await this.auth.changePassword(request.user.id, body.currentPassword, body.newPassword);
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    return reply.header('set-cookie', [`session=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax${secure}`, `csrf_token=; Max-Age=0; Path=/; SameSite=Lax${secure}`]).status(204).send();
  }

  @Post('logout')
  async logout(@Req() request: RequestContext, @Res() reply: ReplyContext) {
    const token = tokenFrom(request.headers.cookie);
    if (token) await this.auth.logout(decodeURIComponent(token));
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    return reply.header('set-cookie', [`session=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax${secure}`, `csrf_token=; Max-Age=0; Path=/; SameSite=Lax${secure}`]).status(204).send();
  }

  @Post('session')
  @UseGuards(SessionAuthGuard)
  session(@Req() request: RequestContext & { user: { id: string; email: string } }) {
    return { user: request.user };
  }
}
