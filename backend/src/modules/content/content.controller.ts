import { ApiBody, ApiCreatedResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Header, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { ContentService } from './content.service.js';
import { createActivityBodySchema, createPromotionBodySchema, updateActivityBodySchema, updatePromotionBodySchema } from './content-admin-body.schemas.js';

type RequestWithUser = { user: { id: string }; requestId?: string; correlationId?: string };
const uuidField = { type: 'string', format: 'uuid' };
const evaluationMoney = { type: 'string', pattern: '^(0|[1-9]\\d{0,17})$' };
const currencyField = { type: 'string', pattern: '^[A-Z]{3}$' };

@Controller({ path: 'content', version: '1' })
@ApiTags('Activities and Promotions')
export class ContentController {
  constructor(private readonly service: ContentService) {}

  @Get('activities') activities(@Query() query: unknown) { return this.service.activities(query); }
  @Get('activities/categories') categories() { return this.service.activityCategories(); }
  @Get('activities/homepage') homepage(@Query() query: unknown) { return this.service.activities({ ...(query as object), placement: 'home_hero' }); }
  @Get('activities/homepage/slider') homepageSlider(@Query() query: unknown) { return this.service.activities({ ...(query as object), placement: 'home_hero' }); }
  @Get('activities/featured') featured(@Query() query: unknown) { return this.service.activities({ ...(query as object), featured: true }); }
  @Get('activities/markets/:marketId') marketActivities(@Param('marketId') marketId: string, @Query() query: unknown) { return this.service.activities({ ...(query as object), market_id: marketId }); }
  @Get('activities/games/:gameId') gameActivities(@Param('gameId') gameId: string, @Query() query: unknown) { return this.service.activities({ ...(query as object), target_type: 'game', target_id: gameId }); }
  @Get('activities/placements/:placement') placement(@Param('placement') placement: string, @Query() query: unknown) { return this.service.activities({ ...(query as object), placement }); }
  @Get('activities/:idOrSlug') activity(@Param('idOrSlug') id: string) { return this.service.activity(id); }
  @Get('promotions') promotions() { return this.service.promotions(); }
  @Get('account/promotions') @Header('Cache-Control', 'private, no-store') @UseGuards(SessionAuthGuard)
  myCoupons(@Req() req: RequestWithUser) { return this.service.myCoupons(req.user.id); }
  @Post('promotions/evaluate') @UseGuards(SessionAuthGuard)
  @ApiBody({ required: true, schema: {
    type: 'object', additionalProperties: false, required: ['code', 'market_id', 'currency_code', 'subtotal_minor', 'items'],
    properties: {
      code: { type: 'string', minLength: 1, maxLength: 64 }, market_id: uuidField, currency_code: currencyField, subtotal_minor: evaluationMoney,
      items: { type: 'array', minItems: 1, maxItems: 100, items: {
        type: 'object', additionalProperties: false, required: ['product_id', 'line_subtotal_minor'],
        properties: { product_id: uuidField, variant_id: uuidField, line_subtotal_minor: evaluationMoney },
      } },
    },
  } })
  @ApiCreatedResponse({ schema: {
    type: 'object', required: ['eligible', 'reason'],
    properties: {
      eligible: { type: 'boolean' }, reason: { type: 'string' }, currency_code: currencyField,
      discount_minor: evaluationMoney, payable_minor: evaluationMoney,
      promotion: { type: 'object', required: ['id', 'code', 'name'], properties: {
        id: uuidField, code: { type: 'string' }, name: { type: 'string' },
      } },
      stacking: { type: 'boolean', enum: [false] }, redemption_reserved: { type: 'boolean', enum: [false] },
    },
  } })
  evaluate(@Req() req: RequestWithUser, @Body() body: unknown) { return this.service.evaluatePromotion(body, req.user.id); }
  @Get('promotions/:idOrCode') promotion(@Param('idOrCode') id: string) { return this.service.promotion(id); }

  @Get('admin/activities') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminActivities(@Query() query: unknown) { return this.service.adminActivities(query); }
  @Get('admin/activities/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @Header('Cache-Control', 'private, no-store')
  adminActivity(@Param('id') id: string) { return this.service.adminActivity(id); }
  @Post('admin/activities') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: createActivityBodySchema })
  createActivity(@Req() req: RequestWithUser, @Body() body: unknown) { return this.service.createActivity(body, req.user.id, req.requestId, req.correlationId); }
  @Patch('admin/activities/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: updateActivityBodySchema })
  updateActivity(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.updateActivity(id, body, req.user.id, req.requestId, req.correlationId); }
  @Post('admin/promotions') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: createPromotionBodySchema })
  createPromotion(@Req() req: RequestWithUser, @Body() body: unknown) { return this.service.createPromotion(body, req.user.id, req.requestId, req.correlationId); }
  @Get('admin/promotions') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminPromotions(@Query() query: unknown) { return this.service.adminPromotions(query); }
  @Get('admin/promotions/:id/usage') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  promotionUsage(@Param('id') id: string) { return this.service.promotionUsage(id); }
  @Patch('admin/promotions/:id/accounts') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  updateCouponAccounts(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.updateDraftCouponAccounts(id, body, req.user.id, req.requestId, req.correlationId); }
  @Patch('admin/promotions/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: updatePromotionBodySchema })
  updatePromotion(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.updatePromotion(id, body, req.user.id, req.requestId, req.correlationId); }
}
