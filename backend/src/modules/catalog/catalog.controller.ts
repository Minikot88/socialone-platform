import { Body, Controller, Delete, ForbiddenException, Get, Header, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthorizationService } from '../access-control/authorization.service.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { CatalogService, pricingPreviewBaseMinorPattern } from './catalog.service.js';
import { configuredInputOpenApi, inputValidationResultOpenApi } from './input-validation.js';
import { catalogVariantUpdateOpenApi } from './catalog-variant.openapi.js';
import { ApiBody, ApiCreatedResponse, ApiOkResponse, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { publicationReadinessOpenApi } from './publication-readiness.openapi.js';
import { pricingRuleBodyOpenApi } from './pricing-rule.openapi.js';

type RequestWithUser = { user: { id: string }; requestId?: string; correlationId?: string };

@Controller({ path: 'catalog', version: '1' })
@ApiTags('Catalog and Pricing')
export class CatalogController {
  constructor(private readonly service: CatalogService, private readonly authorization: AuthorizationService) {}

  @Get('products') list(@Query() query: unknown) { return this.service.list(query); }

  @Get('markets') markets() { return this.service.markets(); }

  @Get('admin/markets') @Header('Cache-Control', 'private, no-store')
  @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminMarkets() { return this.service.adminMarkets(); }

  @Post('markets') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  createMarket(@Req() req: RequestWithUser, @Body() body: unknown) { return this.service.createMarket(body, req.user.id, req.requestId, req.correlationId); }

  @Patch('markets/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  updateMarket(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.updateMarket(id, body, req.user.id, req.requestId, req.correlationId); }

  @Get('products/:id') detail(@Param('id') id: string) { return this.service.detail(id); }

  @Post('products') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  create(@Req() req: RequestWithUser, @Body() body: unknown) { return this.service.createProduct(body, req.user.id, req.requestId, req.correlationId); }

  @Patch('products/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  update(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.updateProduct(id, body, req.user.id, req.requestId, req.correlationId); }

  @Get('admin/products/:id') @Header('Cache-Control', 'private, no-store') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminProduct(@Param('id') id: string) { return this.service.adminProduct(id); }

  @Get('admin/development-preview') @Header('Cache-Control', 'private, no-store')
  @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  developmentPreview(@Query() query: unknown) { return this.service.developmentPreview(query); }

  @Get('admin/development-preview/:id') @Header('Cache-Control', 'private, no-store')
  @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  developmentPreviewDetail(@Param('id') id: string, @Query() query: unknown) { return this.service.developmentPreviewDetail(id, query); }

  @Patch('admin/products/:id/primary-image') @Header('Cache-Control', 'private, no-store') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: { type: 'object', additionalProperties: false, required: ['asset_id', 'row_version'], properties: {
    asset_id: { type: 'string', format: 'uuid' }, row_version: { type: 'integer', minimum: 1, maximum: 2147483646 },
  } } })
  @ApiOkResponse({ schema: { type: 'object', additionalProperties: false, required: ['product_id', 'asset_id', 'row_version'], properties: {
    product_id: { type: 'string', format: 'uuid' }, asset_id: { type: 'string', format: 'uuid' }, row_version: { type: 'integer', minimum: 2 },
  } } })
  primaryImage(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) {
    return this.service.setDraftPrimaryImage(id, body, req.user.id, req.requestId, req.correlationId);
  }

  @Get('admin/products/:id/publication-readiness') @Header('Cache-Control', 'private, no-store') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiOkResponse({ schema: publicationReadinessOpenApi })
  publicationReadiness(@Param('id') id: string) { return this.service.publicationReadinessForAdmin(id); }

  @Patch('admin/products/:id/publication') @Header('Cache-Control', 'private, no-store') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: { type: 'object', additionalProperties: false, required: ['status', 'row_version'], properties: {
    status: { type: 'string', enum: ['published', 'draft'] }, row_version: { type: 'integer', minimum: 1, maximum: 2147483646 },
  } } })
  @ApiOkResponse({ schema: { type: 'object', additionalProperties: false, required: ['product_id', 'status', 'row_version'], properties: {
    product_id: { type: 'string', format: 'uuid' }, status: { type: 'string', enum: ['published', 'draft'] },
    row_version: { type: 'integer', minimum: 2, maximum: 2147483647 },
  } } })
  setPublication(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) {
    return this.service.setAdminPublication(id, body, req.user.id, req.requestId, req.correlationId);
  }

  @Get('admin/products/:id/distribution-approval') @Header('Cache-Control', 'private, no-store') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  async distributionApprovalState(@Req() req: RequestWithUser, @Param('id') id: string) {
    if (!(await this.authorization.isOwner(req.user.id))) throw new ForbiddenException('Owner approval required');
    return this.service.distributionApprovalForAdmin(id);
  }

  @Post('admin/products/:id/distribution-approval') @Header('Cache-Control', 'private, no-store') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  async distributionApproval(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) {
    if (!(await this.authorization.isOwner(req.user.id))) throw new ForbiddenException('Owner approval required');
    return this.service.setDistributionApproval(id, body, req.user.id, req.requestId, req.correlationId);
  }

  @Patch('admin/products/:id/draft') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  updateDraft(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.updateDraftProduct(id, body, req.user.id, req.requestId, req.correlationId); }

  @Post('admin/products/:id/draft/categories') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: { type: 'object', additionalProperties: false, required: ['category_id', 'row_version'], properties: {
    category_id: { type: 'string', format: 'uuid' }, row_version: { type: 'integer', minimum: 1, maximum: 2147483646 },
  } } })
  @ApiCreatedResponse({ schema: { type: 'object', additionalProperties: false, required: ['product_id', 'category_id', 'row_version'], properties: {
    product_id: { type: 'string', format: 'uuid' }, category_id: { type: 'string', format: 'uuid' }, row_version: { type: 'integer', minimum: 2 },
  } } })
  addDraftCategory(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) {
    return this.service.addDraftCategory(id, body, req.user.id, req.requestId, req.correlationId);
  }

  @Get('admin/products') @Header('Cache-Control', 'private, no-store') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiQuery({ name: 'readiness', required: false, enum: ['true', 'false'], description: 'Include advisory draft readiness and blockers for pages of up to 25 products.' })
  adminProducts(@Query() query: unknown) { return this.service.adminProducts(query); }

  @Get('admin/variants') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminVariants(@Query() query: unknown) { return this.service.adminVariants(query); }

  @Post('products/:id/archive') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  archive(@Req() req: RequestWithUser, @Param('id') id: string) { return this.service.archiveProduct(id, req.user.id, req.requestId, req.correlationId); }

  @Post('products/:id/variants') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  variant(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.createVariant(id, body, req.user.id, req.requestId, req.correlationId); }

  @Patch('variants/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: catalogVariantUpdateOpenApi })
  variantStatus(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.updateAdminVariant(id, body, req.user.id, req.requestId, req.correlationId); }

  @Post('products/:id/categories') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  category(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.linkProduct(id, 'category', body, req.user.id, req.requestId, req.correlationId); }

  @Post('products/:id/images') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: { type: 'object', additionalProperties: false, required: ['asset_id'], properties: {
    asset_id: { type: 'string', format: 'uuid', description: 'Approved public artwork already available on the storefront.' },
    alt_text: { type: 'string', maxLength: 500 },
    sort_order: { type: 'integer', minimum: 0, maximum: 2147483647, default: 0 },
    is_primary: { type: 'boolean', default: false },
  } } })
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

  @Get('admin/variants/:id/initial-price') @Header('Cache-Control', 'private, no-store')
  @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage', 'catalog.pricing.manage')
  initialPrice(@Param('id') id: string) { return this.service.previewInitialPrice(id); }

  @Post('admin/variants/:id/initial-price') @Header('Cache-Control', 'private, no-store')
  @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage', 'catalog.pricing.manage')
  applyInitialPrice(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) {
    return this.service.applyInitialPrice(id, body, req.user.id, req.requestId, req.correlationId);
  }

  @Get('variants/:id/availability') availability(@Param('id') id: string) { return this.service.availability(id); }

  @Post('variants/:id/input-validation')
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiBody({ required: true, schema: configuredInputOpenApi })
  @ApiCreatedResponse({ schema: inputValidationResultOpenApi })
  validateInput(@Param('id') id: string, @Body() body: unknown) { return this.service.validateInput(id, body); }

  @Get('variants/:id/input-requirements') inputRequirements(@Param('id') id: string) { return this.service.inputRequirements(id); }

  @Post('variants/:id/input-schema') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  configureInput(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.configureInput(id, body, req.user.id, req.requestId, req.correlationId); }

  @Post('variants/:id/inventory') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.inventory.manage')
  inventory(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.setInventory(id, body, req.user.id, req.requestId, req.correlationId); }

  @Post('pricing-rules') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.pricing.manage')
  @ApiBody({ required: true, schema: pricingRuleBodyOpenApi })
  pricingRule(@Req() req: RequestWithUser, @Body() body: unknown) { return this.service.createPricingRule(body, req.user.id, req.requestId, req.correlationId); }

  @Get('pricing-rules') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.pricing.manage')
  pricingRules(@Query('page') page?: string, @Query('pageSize') pageSize?: string) { return this.service.listPricingRules(page ? Number(page) : 1, pageSize ? Number(pageSize) : 25); }

  @Post('pricing-rules/resolve-preview') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.pricing.manage')
  @ApiBody({ required: true, schema: { type: 'object', additionalProperties: false, required: ['variant_id', 'base_minor'], properties: {
    variant_id: { type: 'string', format: 'uuid' }, provider_id: { type: 'string', format: 'uuid' }, base_minor: { type: 'string', pattern: pricingPreviewBaseMinorPattern.source },
  } } })
  resolvePricingPreview(@Body() body: unknown) { return this.service.previewScopedPrice(body); }

  @Patch('pricing-rules/:id/status') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.pricing.manage')
  pricingRuleStatus(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.setPricingRuleStatus(id, body, req.user.id, req.requestId, req.correlationId); }

  @Post('pricing-rules/:id/preview') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.pricing.manage')
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiBody({ required: true, schema: {
    type: 'object', additionalProperties: false, required: ['base_minor'],
    properties: { base_minor: { type: 'string', pattern: pricingPreviewBaseMinorPattern.source } },
  } })
  @ApiCreatedResponse({ schema: {
    type: 'object', required: ['retail_minor'], properties: { retail_minor: { type: 'string' } },
  } })
  previewPrice(@Param('id') id: string, @Body() body: unknown) { return this.service.previewPrice(id, body); }

  @Get('variants/:id/inventory-movements') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.inventory.manage')
  movements(@Param('id') id: string, @Query('page') page?: string, @Query('pageSize') pageSize?: string) { return this.service.movements(id, page ? Number(page) : 1, pageSize ? Number(pageSize) : 25); }

  @Get('variants/:id/price-history') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.pricing.manage')
  priceHistory(@Param('id') id: string, @Query('page') page?: string, @Query('pageSize') pageSize?: string) { return this.service.priceHistory(id, page ? Number(page) : 1, pageSize ? Number(pageSize) : 25); }
}
