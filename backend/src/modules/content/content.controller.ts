import { ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { ContentService } from './content.service.js';

type RequestWithUser = { user: { id: string }; requestId?: string; correlationId?: string };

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
  @Post('promotions/evaluate') @UseGuards(SessionAuthGuard)
  evaluate(@Req() req: RequestWithUser, @Body() body: unknown) { return this.service.evaluatePromotion(body, req.user.id); }
  @Get('promotions/:idOrCode') promotion(@Param('idOrCode') id: string) { return this.service.promotion(id); }

  @Get('admin/activities') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminActivities(@Query() query: unknown) { return this.service.adminActivities(query); }
  @Post('admin/activities') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  createActivity(@Req() req: RequestWithUser, @Body() body: unknown) { return this.service.createActivity(body, req.user.id, req.requestId, req.correlationId); }
  @Patch('admin/activities/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  updateActivity(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.updateActivity(id, body, req.user.id, req.requestId, req.correlationId); }
  @Post('admin/promotions') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  createPromotion(@Req() req: RequestWithUser, @Body() body: unknown) { return this.service.createPromotion(body, req.user.id, req.requestId, req.correlationId); }
  @Get('admin/promotions') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminPromotions(@Query() query: unknown) { return this.service.adminPromotions(query); }
  @Get('admin/promotions/:id/usage') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  promotionUsage(@Param('id') id: string) { return this.service.promotionUsage(id); }
  @Patch('admin/promotions/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  updatePromotion(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.updatePromotion(id, body, req.user.id, req.requestId, req.correlationId); }
}
