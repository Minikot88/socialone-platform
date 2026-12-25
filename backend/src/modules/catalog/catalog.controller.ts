import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { CatalogService } from './catalog.service.js';
import { ApiTags } from '@nestjs/swagger';

type RequestWithUser = { user: { id: string }; requestId?: string; correlationId?: string };

@Controller({ path: 'catalog', version: '1' })
@ApiTags('Catalog and Pricing')
export class CatalogController {
  constructor(private readonly service: CatalogService) {}

  @Get('products') list(@Query() query: unknown) { return this.service.list(query); }

  @Get('markets') markets() { return this.service.markets(); }

  @Post('markets') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  createMarket(@Req() req: RequestWithUser, @Body() body: unknown) { return this.service.createMarket(body, req.user.id, req.requestId, req.correlationId); }

  @Patch('markets/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  updateMarket(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.updateMarket(id, body, req.user.id, req.requestId, req.correlationId); }

  @Get('products/:id') detail(@Param('id') id: string) { return this.service.detail(id); }

  @Post('products') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  create(@Req() req: RequestWithUser, @Body() body: unknown) { return this.service.createProduct(body, req.user.id, req.requestId, req.correlationId); }

  @Patch('products/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  update(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.updateProduct(id, body, req.user.id, req.requestId, req.correlationId); }

  @Get('admin/products/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminProduct(@Param('id') id: string) { return this.service.adminProduct(id); }

  @Get('admin/products') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminProducts(@Query() query: unknown) { return this.service.adminProducts(query); }

  @Get('admin/variants') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminVariants(@Query() query: unknown) { return this.service.adminVariants(query); }

  @Post('products/:id/archive') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  archive(@Req() req: RequestWithUser, @Param('id') id: string) { return this.service.archiveProduct(id, req.user.id, req.requestId, req.correlationId); }

  @Post('products/:id/variants') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  variant(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.createVariant(id, body, req.user.id, req.requestId, req.correlationId); }

  @Patch('variants/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  variantStatus(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.setVariantStatus(id, body, req.user.id, req.requestId, req.correlationId); }

  @Post('products/:id/categories') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  category(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.linkProduct(id, 'category', body, req.user.id, req.requestId, req.correlationId); }

  @Post('products/:id/images') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  image(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.linkProduct(id, 'image', body, req.user.id, req.requestId, req.correlationId); }

  @Post('products/:id/tags') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  tag(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.linkProduct(id, 'tag', body, req.user.id, req.requestId, req.correlationId); }

  @Delete('products/:id/categories/:linkId') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  unlinkCategory(@Req() req: RequestWithUser, @Param('id') id: string, @Param('linkId') linkId: string) { return this.service.unlinkProduct(id, 'category', linkId, req.user.id, req.requestId, req.correlationId); }

  @Delete('products/:id/images/:linkId') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  unlinkImage(@Req() req: RequestWithUser, @Param('id') id: string, @Param('linkId') linkId: string) { return this.service.unlinkProduct(id, 'image', linkId, req.user.id, req.requestId, req.correlationId); }

  @Delete('products/:id/tags/:linkId') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  unlinkTag(@Req() req: RequestWithUser, @Param('id') id: string, @Param('linkId') linkId: string) { return this.service.unlinkProduct(id, 'tag', linkId, req.user.id, req.requestId, req.correlationId); }

  @Post('variants/:id/prices') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.pricing.manage')
  price(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.setPrice(id, body, req.user.id, req.requestId, req.correlationId); }

  @Get('variants/:id/availability') availability(@Param('id') id: string) { return this.service.availability(id); }

  @Post('variants/:id/input-validation') validateInput(@Param('id') id: string, @Body() body: unknown) { return this.service.validateInput(id, body); }

  @Get('variants/:id/input-requirements') inputRequirements(@Param('id') id: string) { return this.service.inputRequirements(id); }

  @Post('variants/:id/input-schema') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  configureInput(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.configureInput(id, body, req.user.id, req.requestId, req.correlationId); }

  @Post('variants/:id/inventory') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.inventory.manage')
  inventory(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.setInventory(id, body, req.user.id, req.requestId, req.correlationId); }

  @Post('pricing-rules') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.pricing.manage')
  pricingRule(@Req() req: RequestWithUser, @Body() body: unknown) { return this.service.createPricingRule(body, req.user.id, req.requestId, req.correlationId); }

  @Get('pricing-rules') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.pricing.manage')
  pricingRules(@Query('page') page?: string, @Query('pageSize') pageSize?: string) { return this.service.listPricingRules(page ? Number(page) : 1, pageSize ? Number(pageSize) : 25); }

  @Patch('pricing-rules/:id/status') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.pricing.manage')
  pricingRuleStatus(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.setPricingRuleStatus(id, body, req.user.id, req.requestId, req.correlationId); }

  @Post('pricing-rules/:id/preview') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.pricing.manage')
  previewPrice(@Param('id') id: string, @Body() body: unknown) { return this.service.previewPrice(id, body); }

  @Get('variants/:id/inventory-movements') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.inventory.manage')
  movements(@Param('id') id: string, @Query('page') page?: string, @Query('pageSize') pageSize?: string) { return this.service.movements(id, page ? Number(page) : 1, pageSize ? Number(pageSize) : 25); }

  @Get('variants/:id/price-history') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.pricing.manage')
  priceHistory(@Param('id') id: string, @Query('page') page?: string, @Query('pageSize') pageSize?: string) { return this.service.priceHistory(id, page ? Number(page) : 1, pageSize ? Number(pageSize) : 25); }
}
