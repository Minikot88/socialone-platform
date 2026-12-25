import { BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';

type UserRequest = { user: { id: string; email: string; sessionId: string }; requestId?: string; correlationId?: string; ip?: string };
const profileSchema = z.object({ displayName: z.string().trim().min(1).max(120), phoneE164: z.string().regex(/^\+[1-9]\d{7,14}$/u).optional() });
const preferenceSchema = z.object({ locale: z.string().min(2).max(35), theme: z.enum(['system', 'light', 'dark']), timezone: z.string().min(1).max(80) });
const addressSchema = z.object({ label: z.string().max(60).optional(), recipient: z.string().min(1).max(160), phoneE164: z.string().regex(/^\+[1-9]\d{7,14}$/u).optional(), line1: z.string().min(1).max(200), line2: z.string().max(200).optional(), city: z.string().min(1).max(100), region: z.string().max(100).optional(), postalCode: z.string().max(24).optional(), countryCode: z.string().length(2).toUpperCase(), isDefault: z.boolean().default(false) });
const consentSchema = z.object({ purpose: z.string().min(1).max(80), policyVersion: z.string().min(1).max(40), decision: z.enum(['granted', 'denied']), source: z.enum(['web', 'mobile', 'admin']), legalDocumentVersionId: z.string().uuid().optional() }).strict();

@Controller({ path: 'users/me', version: '1' })
@UseGuards(SessionAuthGuard)
export class UsersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async getCurrentUser(@Req() request: UserRequest) {
    return this.prisma.identityUsers.findUnique({
      where: { id: request.user.id },
      select: { id: true, email_normalized: true, username_normalized: true, status: true, email_verified_at: true, created_at: true, fromIdentityUserProfilesUserId: true, fromIdentityUserPreferencesUserId: true },
    });
  }

  @Patch('profile')
  async updateProfile(@Req() request: UserRequest, @Body(new ZodValidationPipe(profileSchema)) body: z.infer<typeof profileSchema>) {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.identityUserProfiles.findUnique({ where: { user_id: request.user.id }, select: { display_name: true, phone_e164: true } });
      const profile = await tx.identityUserProfiles.upsert({ where: { user_id: request.user.id }, create: { user_id: request.user.id, display_name: body.displayName, phone_e164: body.phoneE164 }, update: { display_name: body.displayName, phone_e164: body.phoneE164 } });
      const audit = await tx.auditEvents.create({ data: { actor_user_id: request.user.id, actor_type: 'user', action: 'user.profile.update', entity_schema: 'identity', entity_type: 'user_profiles', entity_id: profile.id, outcome: 'success', request_id: request.requestId, correlation_id: request.correlationId, role_snapshot: [] } });
      await tx.auditEventChanges.createMany({ data: ['display_name', 'phone_e164'].map((field_name) => ({ event_id: audit.id, field_name, before_redacted: before ? '[REDACTED]' : undefined, after_redacted: '[REDACTED]', redaction_class: 'personal_data' })) });
      return profile;
    });
  }

  @Patch('preferences')
  async updatePreferences(@Req() request: UserRequest, @Body(new ZodValidationPipe(preferenceSchema)) body: z.infer<typeof preferenceSchema>) {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.identityUserPreferences.findUnique({ where: { user_id: request.user.id }, select: { locale: true, theme: true, timezone: true } });
      const preferences = await tx.identityUserPreferences.upsert({ where: { user_id: request.user.id }, create: { user_id: request.user.id, locale: body.locale, theme: body.theme, timezone: body.timezone }, update: { locale: body.locale, theme: body.theme, timezone: body.timezone } });
      const audit = await tx.auditEvents.create({ data: { actor_user_id: request.user.id, actor_type: 'user', action: 'user.preferences.update', entity_schema: 'identity', entity_type: 'user_preferences', entity_id: preferences.id, outcome: 'success', request_id: request.requestId, correlation_id: request.correlationId, role_snapshot: [] } });
      await tx.auditEventChanges.create({ data: { event_id: audit.id, field_name: 'preferences', before_redacted: before ?? undefined, after_redacted: { locale: body.locale, theme: body.theme, timezone: body.timezone }, redaction_class: 'configuration' } });
      return preferences;
    });
  }

  @Get('addresses')
  listAddresses(@Req() request: UserRequest) {
    return this.prisma.identityUserAddresses.findMany({ where: { user_id: request.user.id }, orderBy: { created_at: 'desc' } });
  }

  @Post('addresses')
  async createAddress(@Req() request: UserRequest, @Body(new ZodValidationPipe(addressSchema)) body: z.infer<typeof addressSchema>) {
    return this.prisma.$transaction(async (tx) => {
      if (body.isDefault) await tx.identityUserAddresses.updateMany({ where: { user_id: request.user.id }, data: { is_default: false } });
      const address = await tx.identityUserAddresses.create({ data: { user_id: request.user.id, label: body.label, recipient: body.recipient, phone_e164: body.phoneE164, line1: body.line1, line2: body.line2, city: body.city, region: body.region, postal_code: body.postalCode, country_code: body.countryCode, is_default: body.isDefault } });
      const audit = await tx.auditEvents.create({ data: { actor_user_id: request.user.id, actor_type: 'user', action: 'user.address.create', entity_schema: 'identity', entity_type: 'user_addresses', entity_id: address.id, outcome: 'success', request_id: request.requestId, correlation_id: request.correlationId, role_snapshot: [] } });
      await tx.auditEventChanges.create({ data: { event_id: audit.id, field_name: 'address', after_redacted: '[REDACTED]', redaction_class: 'personal_data' } });
      return address;
    });
  }

  @Patch('addresses/:id')
  async updateAddress(@Req() request: UserRequest, @Param('id') id: string, @Body(new ZodValidationPipe(addressSchema)) body: z.infer<typeof addressSchema>) {
    return this.prisma.$transaction(async (tx) => {
      if (body.isDefault) await tx.identityUserAddresses.updateMany({ where: { user_id: request.user.id }, data: { is_default: false } });
      const changed = await tx.identityUserAddresses.updateMany({ where: { id, user_id: request.user.id }, data: { label: body.label, recipient: body.recipient, phone_e164: body.phoneE164, line1: body.line1, line2: body.line2, city: body.city, region: body.region, postal_code: body.postalCode, country_code: body.countryCode, is_default: body.isDefault } });
      if (!changed.count) throw new NotFoundException();
      const audit = await tx.auditEvents.create({ data: { actor_user_id: request.user.id, actor_type: 'user', action: 'user.address.update', entity_schema: 'identity', entity_type: 'user_addresses', entity_id: id, outcome: 'success', request_id: request.requestId, correlation_id: request.correlationId, role_snapshot: [] } });
      await tx.auditEventChanges.create({ data: { event_id: audit.id, field_name: 'address', before_redacted: '[REDACTED]', after_redacted: '[REDACTED]', redaction_class: 'personal_data' } });
      return tx.identityUserAddresses.findFirst({ where: { id, user_id: request.user.id } });
    });
  }

  @Delete('addresses/:id')
  async deleteAddress(@Req() request: UserRequest, @Param('id') id: string) {
    return this.prisma.$transaction(async (tx) => {
      const removed = await tx.identityUserAddresses.deleteMany({ where: { id, user_id: request.user.id } });
      if (removed.count) {
        const audit = await tx.auditEvents.create({ data: { actor_user_id: request.user.id, actor_type: 'user', action: 'user.address.delete', entity_schema: 'identity', entity_type: 'user_addresses', entity_id: id, outcome: 'success', request_id: request.requestId, correlation_id: request.correlationId, role_snapshot: [] } });
        await tx.auditEventChanges.create({ data: { event_id: audit.id, field_name: 'address', before_redacted: '[REDACTED]', redaction_class: 'personal_data' } });
      }
      return { deleted: removed.count === 1 };
    });
  }

  @Post('consents')
  async recordConsent(@Req() request: UserRequest, @Body(new ZodValidationPipe(consentSchema)) body: z.infer<typeof consentSchema>) {
    return this.prisma.$transaction(async (tx) => {
      if (body.legalDocumentVersionId) {
        const legalVersion = await tx.contentLegalDocumentVersions.findFirst({ where: { id: body.legalDocumentVersionId, version: body.policyVersion, status: 'published', relatedDocumentId: { code: body.purpose, enabled: true } }, select: { id: true } });
        if (!legalVersion) throw new BadRequestException('Legal document version is not published or does not match the consent');
      }
      const consent = await tx.identityUserConsents.create({ data: { user_id: request.user.id, purpose: body.purpose, policy_version: body.policyVersion, decision: body.decision, source: body.source, legal_document_version_id: body.legalDocumentVersionId } });
      await tx.auditEvents.create({ data: { actor_user_id: request.user.id, actor_type: 'user', action: 'user.consent.record', entity_schema: 'identity', entity_type: 'user_consents', entity_id: consent.id, outcome: 'success', request_id: request.requestId, correlation_id: request.correlationId, role_snapshot: [] } });
      return consent;
    });
  }

  @Get('sessions')
  async sessions(@Req() request: UserRequest) {
    return this.prisma.identityUserSessions.findMany({ where: { user_id: request.user.id, revoked_at: null, expires_at: { gt: new Date() } }, select: { id: true, auth_strength: true, expires_at: true, last_seen_at: true, created_at: true }, orderBy: { created_at: 'desc' } });
  }

  @Delete('sessions/:id')
  async revokeSession(@Req() request: UserRequest, @Param('id') id: string) {
    const result = await this.prisma.identityUserSessions.updateMany({ where: { id, user_id: request.user.id, revoked_at: null }, data: { revoked_at: new Date() } });
    if (result.count) await this.prisma.auditSecurityEvents.create({ data: { user_id: request.user.id, event_type: 'auth.session_revoked', outcome: 'success', details_redacted: { session_id: id, current_session: id === request.user.sessionId } } });
    return { revoked: result.count === 1 };
  }

  @Get('security')
  async security(@Req() request: UserRequest) {
    const methods = await this.prisma.identityMfaMethods.findMany({ where: { user_id: request.user.id }, select: { method_type: true, enabled_at: true, created_at: true } });
    const recoveryCodesRemaining = await this.prisma.identityMfaRecoveryCodes.count({ where: { user_id: request.user.id, consumed_at: null } });
    return { mfaEnabled: methods.some((method) => method.enabled_at !== null), methods: methods.map(({ method_type, enabled_at, created_at }) => ({ type: method_type, enabled: enabled_at !== null, createdAt: created_at })), recoveryCodesRemaining };
  }

  @Post('deletion-request')
  async requestDeletion(@Req() request: UserRequest) {
    const existing = await this.prisma.identityUserDeletionRequests.findFirst({ where: { user_id: request.user.id, status: 'requested' } });
    if (existing) return existing;
    return this.prisma.$transaction(async (tx) => {
      const dueAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      const item = await tx.identityUserDeletionRequests.create({ data: { user_id: request.user.id, due_at: dueAt, status: 'requested' } });
      await tx.auditEvents.create({ data: { actor_user_id: request.user.id, actor_type: 'user', action: 'user.deletion.request', entity_schema: 'identity', entity_type: 'user_deletion_requests', entity_id: item.id, outcome: 'success', request_id: request.requestId, correlation_id: request.correlationId, role_snapshot: [] } });
      return item;
    });
  }
}
