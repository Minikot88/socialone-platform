import { Body, Controller, Get, Header, NotFoundException, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBody, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { AuthorizationService } from '../access-control/authorization.service.js';
import { SupportService } from './support.service.js';

type RequestUser = { user: { id: string } };
const entityIdPipe = new ZodValidationPipe(z.string().uuid());
const pageSchema = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25), q: z.string().trim().max(120).optional(), status: z.string().trim().max(40).optional() }).strict();
const assigneePageSchema = pageSchema.omit({ status: true });
const ticketSchema = z.object({ subject: z.string().trim().min(3).max(180), body: z.string().trim().min(3).max(8000), categoryId: z.string().uuid().optional(), orderId: z.string().uuid().optional() }).strict();
const replySchema = z.object({ body: z.string().trim().min(1).max(8000), attachmentAssetIds: z.array(z.string().uuid()).max(5).default([]) }).strict();
const ticketUpdateSchema = z.object({ status: z.enum(['open', 'in_progress', 'waiting_staff', 'waiting_customer', 'resolved', 'closed']).optional(), priority: z.enum(['low', 'normal', 'high', 'urgent']).optional(), assigneeId: z.string().uuid().nullable().optional(), expectedAssigneeId: z.string().uuid().nullable().optional(), reason: z.string().trim().min(3).max(500) }).strict();
const reviewSchema = z.object({ orderItemId: z.string().uuid(), rating: z.number().int().min(1).max(5), body: z.string().trim().max(4000).optional(), imageAssetIds: z.array(z.string().uuid()).max(5).default([]) }).strict();
const reviewReportReasons = ['spam', 'harassment', 'misleading', 'privacy', 'other'] as const;
const reviewReportSchema = z.object({ reasonCode: z.enum(reviewReportReasons), details: z.string().trim().max(1000).optional() }).strict();
const moderationSchema = z.object({ status: z.enum(['approved', 'rejected']), reason: z.string().trim().min(3).max(500) }).strict();
const reportResolutionSchema = z.object({ status: z.enum(['reviewing', 'resolved', 'rejected']), moderationReason: z.string().trim().min(3).max(500), resolution: z.string().trim().min(3).max(1000).optional() }).strict();

const uuidBodyField = { type: 'string', format: 'uuid' };
const reportResolutionProperties = {
  moderationReason: { type: 'string', minLength: 3, maxLength: 500, description: 'Length after trimming whitespace.' },
  resolution: { type: 'string', minLength: 3, maxLength: 1000, description: 'Length after trimming whitespace.' },
};

@Controller({ path: 'support', version: '1' })
@ApiTags('Support and Reviews')
@UseGuards(SessionAuthGuard)
export class SupportController {
  constructor(private readonly support: SupportService, private readonly authorization: AuthorizationService) {}
  @Get('ticket-categories') categories() { return this.support.ticketCategories(); }
  @Get('tickets/me') myTickets(@Req() req: RequestUser, @Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.support.ticketsForUser(req.user.id, query); }
  @Post('tickets')
  @ApiBody({ required: true, schema: {
    type: 'object', additionalProperties: false, required: ['subject', 'body'],
    properties: {
      subject: { type: 'string', minLength: 3, maxLength: 180, description: 'Length after trimming whitespace.' },
      body: { type: 'string', minLength: 3, maxLength: 8000, description: 'Length after trimming whitespace.' },
      categoryId: uuidBodyField,
      orderId: { ...uuidBodyField, description: 'If supplied, the order must belong to the authenticated customer.' },
    },
  } })
  createTicket(@Req() req: RequestUser, @Body(new ZodValidationPipe(ticketSchema)) body: z.infer<typeof ticketSchema>) { return this.support.createTicket(req.user.id, body); }
  @Get('tickets/me/:id')
  @Header('Cache-Control', 'private, no-store')
  async ticket(@Req() req: RequestUser, @Param('id', entityIdPipe) id: string) { const ticket = await this.support.ticketForUser(req.user.id, id); if (!ticket) throw new NotFoundException(); return ticket; }
  @Post('tickets/me/:id/messages') reply(@Req() req: RequestUser, @Param('id', entityIdPipe) id: string, @Body(new ZodValidationPipe(replySchema)) body: z.infer<typeof replySchema>) { return this.support.reply(req.user.id, id, body.body, false, body.attachmentAssetIds); }

  @Get('reviews/order-items/:orderItemId') reviews(@Param('orderItemId', entityIdPipe) id: string, @Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.support.publicReviews(id, query); }
  @Get('reviews/order-items/:orderItemId/summary') summary(@Param('orderItemId', entityIdPipe) id: string) { return this.support.reviewSummary(id); }
  @Post('reviews')
  @ApiBody({ required: true, schema: {
    type: 'object', additionalProperties: false, required: ['orderItemId', 'rating'],
    properties: {
      orderItemId: { ...uuidBodyField, description: 'An item from a completed or partially refunded order owned by the customer.' },
      rating: { type: 'integer', minimum: 1, maximum: 5 },
      body: { type: 'string', maxLength: 4000, description: 'Length after trimming whitespace.' },
      imageAssetIds: { type: 'array', items: uuidBodyField, maxItems: 5, default: [], description: 'References must be clean, approved public media. Duplicate IDs are combined.' },
    },
  } })
  createReview(@Req() req: RequestUser, @Body(new ZodValidationPipe(reviewSchema)) body: z.infer<typeof reviewSchema>) { return this.support.createReview(req.user.id, body); }
  @Post('reviews/:id/report')
  @ApiBody({ required: true, schema: {
    type: 'object', additionalProperties: false, required: ['reasonCode'],
    properties: {
      reasonCode: { type: 'string', enum: [...reviewReportReasons] },
      details: { type: 'string', maxLength: 1000, description: 'Length after trimming whitespace.' },
    },
  } })
  reportReview(@Req() req: RequestUser, @Param('id', entityIdPipe) id: string, @Body(new ZodValidationPipe(reviewReportSchema)) body: z.infer<typeof reviewReportSchema>) { return this.support.reportReview(req.user.id, id, body.reasonCode, body.details); }

  @Get('admin/tickets') @UseGuards(PermissionGuard) @RequirePermissions('support.tickets.read') adminTickets(@Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.support.adminTickets(query); }
  @Get('admin/ticket-assignees')
  @UseGuards(PermissionGuard)
  @RequirePermissions('support.tickets.read', 'support.tickets.manage')
  ticketAssignees(@Query(new ZodValidationPipe(assigneePageSchema)) query: z.infer<typeof assigneePageSchema>) { return this.support.ticketAssignees(query); }
  @Get('admin/tickets/:id')
  @Header('Cache-Control', 'private, no-store')
  @UseGuards(PermissionGuard)
  @RequirePermissions('support.tickets.read')
  async adminTicket(@Req() req: RequestUser, @Param('id', new ZodValidationPipe(z.string().uuid())) id: string) {
    const ticket = await this.support.adminTicket(id);
    const canManage = await this.authorization.hasPermission(req.user.id, 'support.tickets.manage');
    return { ...ticket, canManage };
  }
  @Post('admin/tickets/:id/messages') @UseGuards(PermissionGuard) @RequirePermissions('support.tickets.manage') adminReply(@Req() req: RequestUser, @Param('id', entityIdPipe) id: string, @Body(new ZodValidationPipe(replySchema)) body: z.infer<typeof replySchema>) { return this.support.reply(req.user.id, id, body.body, true, body.attachmentAssetIds); }
  @Patch('admin/tickets/:id') @UseGuards(PermissionGuard) @RequirePermissions('support.tickets.manage') updateTicket(@Req() req: RequestUser, @Param('id', entityIdPipe) id: string, @Body(new ZodValidationPipe(ticketUpdateSchema)) body: z.infer<typeof ticketUpdateSchema>) { return this.support.updateTicket(req.user.id, id, body); }
  @Get('admin/reviews') @UseGuards(PermissionGuard) @RequirePermissions('support.reviews.manage') adminReviews(@Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.support.adminReviews(query); }
  @Patch('admin/reviews/:id') @UseGuards(PermissionGuard) @RequirePermissions('support.reviews.manage') moderateReview(@Req() req: RequestUser, @Param('id', entityIdPipe) id: string, @Body(new ZodValidationPipe(moderationSchema)) body: z.infer<typeof moderationSchema>) { return this.support.moderateReview(req.user.id, id, body.status, body.reason); }
  @Get('admin/review-reports') @UseGuards(PermissionGuard) @RequirePermissions('support.reviews.manage') reviewReports(@Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.support.adminReviewReports(query); }
  @Patch('admin/review-reports/:id') @UseGuards(PermissionGuard) @RequirePermissions('support.reviews.manage')
  @ApiBody({ required: true, schema: { oneOf: [
    { type: 'object', additionalProperties: false, required: ['status', 'moderationReason'], properties: {
      status: { type: 'string', enum: ['reviewing'] }, ...reportResolutionProperties,
    } },
    { type: 'object', additionalProperties: false, required: ['status', 'moderationReason', 'resolution'], properties: {
      status: { type: 'string', enum: ['resolved', 'rejected'] }, ...reportResolutionProperties,
    } },
  ] } })
  resolveReviewReport(@Req() req: RequestUser, @Param('id', entityIdPipe) id: string, @Body(new ZodValidationPipe(reportResolutionSchema)) body: z.infer<typeof reportResolutionSchema>) { return this.support.resolveReviewReport(req.user.id, id, body.status, body.moderationReason, body.resolution); }
}
