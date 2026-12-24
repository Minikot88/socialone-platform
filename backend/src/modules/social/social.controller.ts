import { ApiTags } from '@nestjs/swagger';
import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { SocialService } from './social.service.js';

type RequestWithUser = { user: { id: string }; requestId?: string; correlationId?: string };

@Controller({ path: 'social', version: '1' })
@ApiTags('Social Media Services')
export class SocialController {
  constructor(private readonly service: SocialService, private readonly catalog: CatalogService) {}

  @Get('platforms') platforms() { return this.service.platforms(); }
  @Get('categories') categories() { return this.service.categories(); }
  @Get('services') list(@Query() query: unknown) { return this.service.list(query); }
  @Get('services/:id') detail(@Param('id') id: string) { return this.service.detail(id); }
  @Get('services/:id/availability') availability(@Param('id') id: string) { return this.service.availability(id); }
  @Get('variants/:variantId/input-requirements') inputRequirements(@Param('variantId') id: string) { return this.service.inputRequirements(id); }
  @Post('variants/:variantId/input-validation') validateInput(@Param('variantId') id: string, @Body() body: unknown) { return this.service.validateInput(id, body); }
  @Post('variants/:variantId/price-preview') pricePreview(@Param('variantId') id: string, @Body() body: unknown) { return this.service.pricePreview(id, body); }

  @Get('admin/services') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminList(@Query() query: unknown) { return this.service.adminList(query); }
  @Get('admin/services/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminDetail(@Param('id') id: string) { return this.service.adminDetail(id); }
  @Post('admin/services') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  create(@Req() req: RequestWithUser, @Body() body: unknown) { return this.service.create(body, req.user.id, req.requestId, req.correlationId); }
  @Patch('admin/services/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  update(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.update(id, body, req.user.id, req.requestId, req.correlationId); }
  @Delete('admin/services/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  archive(@Req() req: RequestWithUser, @Param('id') id: string) { return this.service.archive(id, req.user.id, req.requestId, req.correlationId); }
  @Post('admin/services/:id/pause') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  pause(@Req() req: RequestWithUser, @Param('id') id: string) { return this.service.setServiceAvailability(id, false, req.user.id, req.requestId, req.correlationId); }
  @Post('admin/services/:id/resume') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  resume(@Req() req: RequestWithUser, @Param('id') id: string) { return this.service.setServiceAvailability(id, true, req.user.id, req.requestId, req.correlationId); }
  @Post('admin/services/:id/categories') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  linkCategory(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.linkCategory(id, body, req.user.id, req.requestId, req.correlationId); }
  @Delete('admin/services/:id/categories/:categoryId') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  unlinkCategory(@Req() req: RequestWithUser, @Param('id') id: string, @Param('categoryId') categoryId: string) { return this.service.unlinkCategory(id, categoryId, req.user.id, req.requestId, req.correlationId); }
  @Post('admin/services/:id/variants') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  createVariant(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.createVariant(id, body, req.user.id, req.requestId, req.correlationId); }
  @Patch('admin/variants/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  updateVariant(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.updateVariant(id, body, req.user.id, req.requestId, req.correlationId); }
  @Post('admin/variants/:id/prices') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.pricing.manage')
  setPrice(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.catalog.setPrice(id, body, req.user.id, req.requestId, req.correlationId); }
  @Get('admin/variants/:id/price-history') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.pricing.manage')
  priceHistory(@Param('id') id: string, @Query('page') page?: string, @Query('pageSize') pageSize?: string) { return this.catalog.priceHistory(id, page ? Number(page) : 1, pageSize ? Number(pageSize) : 25); }
  @Get('admin/variants/:id/provider-readiness') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.pricing.manage')
  providerReadiness(@Param('id') id: string) { return this.service.providerReadiness(id); }
  @Post('admin/variants/:id/provider-mappings') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  providerMapping(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.createProviderMapping(id, body, req.user.id, req.requestId, req.correlationId); }
  @Patch('admin/provider-mappings/:id/status') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  updateProviderMapping(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.updateProviderMapping(id, body, req.user.id, req.requestId, req.correlationId); }
}
