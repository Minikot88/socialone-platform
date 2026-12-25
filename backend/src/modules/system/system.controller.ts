import { BadRequestException, Body, Controller, Get, Param, Patch, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';

type AdminRequest = { user: { id: string }; requestId?: string; correlationId?: string };
const secretKey = /(password|secret|token|credential|api.?key|private.?key)/i;
const credentialValue = /(?:postgres(?:ql)?:\/\/[^\s/:@]+:[^\s/@]+@|\b(?:Bearer|Basic)\s+[^\s]+|(?:password|secret|token|api[_ -]?key)\s*[:=]\s*\S+)/i;
const settingSchema = z.object({ value: z.union([z.string().max(500), z.number().finite(), z.boolean()]), valueType: z.enum(['string', 'number', 'boolean']), description: z.string().max(300).optional() });
const flagSchema = z.object({ enabled: z.boolean(), rolloutPercent: z.number().int().min(0).max(100), config: z.record(z.union([z.string().max(300), z.number().finite(), z.boolean()])).default({}) });

@Controller({ path: 'system', version: '1' })
export class SystemController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('settings')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.read')
  async settings() {
    const rows = await this.prisma.systemSettings.findMany({ select: { id: true, key: true, value: true, value_type: true, description: true, updated_at: true }, orderBy: { key: 'asc' } });
    return rows.filter((row) => !secretKey.test(row.key));
  }

  @Get('languages')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.read')
  languages() {
    return this.prisma.masterLanguages.findMany({ select: { id: true, locale: true, name: true, native_name: true, active: true, updated_at: true }, orderBy: { locale: 'asc' } });
  }

  @Patch('settings/:key')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.update')
  async updateSetting(@Req() request: AdminRequest, @Param('key') key: string, @Body(new ZodValidationPipe(settingSchema)) body: z.infer<typeof settingSchema>) {
    if (secretKey.test(key) || typeof body.value !== body.valueType || (typeof body.value === 'string' && credentialValue.test(body.value))) throw new BadRequestException('Setting key or value type is not allowed');
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.systemSettings.findUnique({ where: { key }, select: { value: true, value_type: true } });
      const setting = await tx.systemSettings.upsert({ where: { key }, create: { key, value: body.value, value_type: body.valueType, description: body.description, updated_by: request.user.id }, update: { value: body.value, value_type: body.valueType, description: body.description, updated_by: request.user.id } });
      const audit = await tx.auditEvents.create({ data: { actor_user_id: request.user.id, actor_type: 'admin', action: 'system.setting.update', entity_schema: 'system', entity_type: 'settings', entity_id: setting.id, outcome: 'success', request_id: request.requestId, correlation_id: request.correlationId, role_snapshot: [] } });
      const beforeValue = before?.value;
      await tx.auditEventChanges.create({ data: { event_id: audit.id, field_name: 'value', before_redacted: beforeValue === null || beforeValue === undefined ? undefined : (typeof beforeValue === 'string' ? '[REDACTED]' : beforeValue), after_redacted: typeof body.value === 'string' ? '[REDACTED]' : body.value, redaction_class: 'configuration' } });
      return setting;
    });
  }

  @Get('feature-flags')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.feature_flags.read')
  listFeatureFlags() { return this.prisma.systemFeatureFlags.findMany({ select: { id: true, key: true, enabled: true, environment: true, rollout_percent: true, updated_at: true }, orderBy: { key: 'asc' } }); }

  @Patch('feature-flags/:key')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.feature_flags.update')
  async updateFeatureFlag(@Req() request: AdminRequest, @Param('key') key: string, @Body(new ZodValidationPipe(flagSchema)) body: z.infer<typeof flagSchema>) {
    if (secretKey.test(key) || Object.keys(body.config).some((configKey) => secretKey.test(configKey)) || Object.values(body.config).some((value) => typeof value === 'string' && credentialValue.test(value))) throw new BadRequestException('Feature flag configuration contains a prohibited key or value');
    const environment = process.env.NODE_ENV ?? 'development';
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.systemFeatureFlags.findUnique({ where: { key_environment: { key, environment } }, select: { enabled: true, rollout_percent: true, config: true } });
      const flag = await tx.systemFeatureFlags.upsert({ where: { key_environment: { key, environment } }, create: { key, environment, enabled: body.enabled, rollout_percent: body.rolloutPercent, config: body.config, updated_by: request.user.id }, update: { enabled: body.enabled, rollout_percent: body.rolloutPercent, config: body.config, updated_by: request.user.id } });
      const audit = await tx.auditEvents.create({ data: { actor_user_id: request.user.id, actor_type: 'admin', action: 'system.feature_flag.update', entity_schema: 'system', entity_type: 'feature_flags', entity_id: flag.id, outcome: 'success', request_id: request.requestId, correlation_id: request.correlationId, role_snapshot: [] } });
      await tx.auditEventChanges.create({ data: { event_id: audit.id, field_name: 'configuration', before_redacted: before ? { enabled: before.enabled, rollout_percent: before.rollout_percent } : undefined, after_redacted: { enabled: body.enabled, rolloutPercent: body.rolloutPercent }, redaction_class: 'configuration' } });
      return flag;
    });
  }
}
