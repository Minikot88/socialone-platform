import { Body, Controller, Get, NotFoundException, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOkResponse, ApiQuery, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { NotificationService } from './notification.service.js';

type RequestUser = { user: { id: string } };
const pageSchema = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25), type: z.string().trim().max(80).optional() }).strict();
const preferenceSchema = z.object({ channel: z.enum(['in_app']), notificationType: z.string().trim().min(1).max(80), enabled: z.boolean() }).strict();
const templateKeyPattern = /^[a-z][a-z0-9_.-]{1,79}$/u;
const versionQueryPattern = /^(0|[1-9]\d{0,9})$/u;
const maxExpectedVersion = 2147483646;
const templateStatuses = ['draft', 'active', 'retired'] as const;
const templateIdentitySchema = z.object({ templateKey: z.string().regex(templateKeyPattern), locale: z.string().min(2).max(20) }).strict();
const templateAttemptSchema = templateIdentitySchema.extend({
  expectedVersion: z.number().int().min(0).max(maxExpectedVersion), attemptId: z.string().uuid(),
}).strict();
const templateRevisionSchema = templateIdentitySchema.extend({
  expectedVersion: z.string().regex(versionQueryPattern).refine(value => Number(value) <= maxExpectedVersion).optional(),
  attemptId: z.string().uuid().optional(),
}).strict().refine(input => (input.expectedVersion === undefined) === (input.attemptId === undefined));
const templateSchema = templateAttemptSchema.extend({
  title: z.string().trim().min(1).max(180),
  body: z.string().trim().min(1).max(2000),
  status: z.enum(templateStatuses),
}).strict();
const attemptProperties = {
  templateKey: { type: 'string', pattern: templateKeyPattern.source },
  locale: { type: 'string', minLength: 2, maxLength: 20 },
  expectedVersion: { type: 'integer', minimum: 0, maximum: maxExpectedVersion },
  attemptId: { type: 'string', format: 'uuid' },
};
const writeProperties = {
  ...attemptProperties,
  title: { type: 'string', minLength: 1, maxLength: 180 },
  body: { type: 'string', minLength: 1, maxLength: 2000 },
  status: { type: 'string', enum: [...templateStatuses] },
};
const receiptProperties = {
  id: { type: 'string', format: 'uuid' }, template_key: attemptProperties.templateKey,
  channel: { type: 'string', enum: ['in_app'] }, locale: attemptProperties.locale,
  version: { type: 'integer', minimum: 1 }, status: writeProperties.status,
};
const receiptSchema = { type: 'object', properties: receiptProperties, additionalProperties: false, required: Object.keys(receiptProperties) };
const currentVersion = { type: 'integer', minimum: 0 };

@Controller({ path: 'notifications', version: '1' })
@ApiTags('In-app Notifications')
@UseGuards(SessionAuthGuard)
export class NotificationController {
  constructor(private readonly service: NotificationService) {}
  @Get() list(@Req() req: RequestUser, @Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.service.list(req.user.id, query); }
  @Get('unread-count') unread(@Req() req: RequestUser) { return this.service.unreadCount(req.user.id); }
  @Get('preferences') preferences(@Req() req: RequestUser) { return this.service.preferences(req.user.id); }
  @Patch('preferences')
  @ApiBody({ required: true, schema: {
    type: 'object', additionalProperties: false, required: ['channel', 'notificationType', 'enabled'],
    properties: {
      channel: { type: 'string', enum: ['in_app'] },
      notificationType: { type: 'string', minLength: 1, maxLength: 80, description: 'Length after trimming whitespace.' },
      enabled: { type: 'boolean' },
    },
  } })
  setPreference(@Req() req: RequestUser, @Body(new ZodValidationPipe(preferenceSchema)) body: z.infer<typeof preferenceSchema>) { return this.service.setPreference(req.user.id, body.channel, body.notificationType, body.enabled); }
  @Post('read-all') markAll(@Req() req: RequestUser) { return this.service.markAllRead(req.user.id); }
  @Get(':id') async detail(@Req() req: RequestUser, @Param('id') id: string) { const item = await this.service.detail(req.user.id, id); if (!item) throw new NotFoundException(); return item; }
  @Post(':id/read') markRead(@Req() req: RequestUser, @Param('id') id: string) { return this.service.markRead(req.user.id, id); }
  @Get('admin/deliveries') @UseGuards(PermissionGuard) @RequirePermissions('notifications.delivery.read') deliveries(@Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.service.adminDeliveries(query); }
  @Get('admin/templates/revision') @UseGuards(PermissionGuard) @RequirePermissions('notifications.templates.manage')
  @ApiQuery({ name: 'templateKey', schema: attemptProperties.templateKey })
  @ApiQuery({ name: 'locale', schema: attemptProperties.locale })
  @ApiQuery({ name: 'expectedVersion', required: false, description: `Send with attemptId. Maximum ${maxExpectedVersion}.`, schema: { type: 'string', pattern: versionQueryPattern.source } })
  @ApiQuery({ name: 'attemptId', required: false, description: 'Send with expectedVersion.', schema: attemptProperties.attemptId })
  @ApiOkResponse({ schema: { oneOf: [
    { type: 'object', additionalProperties: false, required: ['version'], properties: { version: currentVersion } },
    { type: 'object', additionalProperties: false, required: ['version', 'state', 'receipt'], properties: {
      version: currentVersion, state: { type: 'string', enum: ['committed', 'absent', 'conflict', 'discarded'] },
      receipt: { ...receiptSchema, nullable: true, description: 'Present only for a committed attempt owned by the session.' },
    } },
  ] } })
  templateVersion(@Req() req: RequestUser, @Query(new ZodValidationPipe(templateRevisionSchema)) query: z.infer<typeof templateRevisionSchema>) {
    const { expectedVersion, ...identity } = query;
    return this.service.adminTemplateVersion(req.user.id, { ...identity, expectedVersion: expectedVersion === undefined ? undefined : Number(expectedVersion) });
  }
  @Post('admin/templates/discard-attempt') @UseGuards(PermissionGuard) @RequirePermissions('notifications.templates.manage')
  @ApiBody({ required: true, schema: { type: 'object', additionalProperties: false, required: Object.keys(attemptProperties), properties: attemptProperties } })
  @ApiCreatedResponse({ schema: { type: 'object', additionalProperties: false, required: ['discarded'], properties: { discarded: { type: 'boolean', enum: [true] } } } })
  discardTemplateAttempt(@Req() req: RequestUser, @Body(new ZodValidationPipe(templateAttemptSchema)) body: z.infer<typeof templateAttemptSchema>) { return this.service.discardTemplateAttempt(req.user.id, body); }
  @Get('admin/templates') @UseGuards(PermissionGuard) @RequirePermissions('notifications.templates.manage') templates(@Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.service.adminTemplates(query); }
  @Post('admin/templates') @UseGuards(PermissionGuard) @RequirePermissions('notifications.templates.manage')
  @ApiBody({ required: true, schema: { type: 'object', additionalProperties: false, required: Object.keys(writeProperties), properties: writeProperties } })
  @ApiCreatedResponse({ schema: receiptSchema })
  saveTemplate(@Req() req: RequestUser, @Body(new ZodValidationPipe(templateSchema)) body: z.infer<typeof templateSchema>) { return this.service.saveTemplate(req.user.id, body); }
}
