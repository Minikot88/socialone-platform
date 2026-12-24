import { Body, Controller, Get, NotFoundException, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { NotificationService } from './notification.service.js';

type RequestUser = { user: { id: string } };
const pageSchema = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25), type: z.string().trim().max(80).optional() }).strict();
const preferenceSchema = z.object({ channel: z.enum(['in_app']), notificationType: z.string().trim().min(1).max(80), enabled: z.boolean() }).strict();
const templateSchema = z.object({ templateKey: z.string().regex(/^[a-z][a-z0-9_.-]{1,79}$/u), locale: z.string().min(2).max(20), title: z.string().trim().min(1).max(180), body: z.string().trim().min(1).max(2000), status: z.enum(['draft', 'active', 'paused']) }).strict();

@Controller({ path: 'notifications', version: '1' })
@ApiTags('In-app Notifications')
@UseGuards(SessionAuthGuard)
export class NotificationController {
  constructor(private readonly service: NotificationService) {}
  @Get() list(@Req() req: RequestUser, @Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.service.list(req.user.id, query); }
  @Get('unread-count') unread(@Req() req: RequestUser) { return this.service.unreadCount(req.user.id); }
  @Get('preferences') preferences(@Req() req: RequestUser) { return this.service.preferences(req.user.id); }
  @Patch('preferences') setPreference(@Req() req: RequestUser, @Body(new ZodValidationPipe(preferenceSchema)) body: z.infer<typeof preferenceSchema>) { return this.service.setPreference(req.user.id, body.channel, body.notificationType, body.enabled); }
  @Post('read-all') markAll(@Req() req: RequestUser) { return this.service.markAllRead(req.user.id); }
  @Get(':id') async detail(@Req() req: RequestUser, @Param('id') id: string) { const item = await this.service.detail(req.user.id, id); if (!item) throw new NotFoundException(); return item; }
  @Post(':id/read') markRead(@Req() req: RequestUser, @Param('id') id: string) { return this.service.markRead(req.user.id, id); }
  @Get('admin/deliveries') @UseGuards(PermissionGuard) @RequirePermissions('notifications.delivery.read') deliveries(@Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.service.adminDeliveries(query); }
  @Get('admin/templates') @UseGuards(PermissionGuard) @RequirePermissions('notifications.templates.manage') templates(@Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.service.adminTemplates(query); }
  @Post('admin/templates') @UseGuards(PermissionGuard) @RequirePermissions('notifications.templates.manage') saveTemplate(@Req() req: RequestUser, @Body(new ZodValidationPipe(templateSchema)) body: z.infer<typeof templateSchema>) { return this.service.saveTemplate(req.user.id, body); }
}
