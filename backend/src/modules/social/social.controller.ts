import { ApiBody, ApiCreatedResponse, ApiOkResponse, ApiParam, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Delete, Get, Header, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { storedAds4uOptionsQuery } from './stored-ads4u-draft.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { configuredInputOpenApi, inputValidationResultOpenApi } from '../catalog/input-validation.js';
import { SocialService, socialPricePreviewPatterns } from './social.service.js';
import { createProviderMappingOpenApi, updateProviderMappingStatusOpenApi } from '../integration/provider-mapping.openapi.js';
import { socialAdminListOpenApi, socialServiceCreateOpenApi, socialServiceUpdateOpenApi, socialVariantCreateOpenApi, socialVariantPriceOpenApi, socialVariantUpdateOpenApi } from './social-admin.openapi.js';

type RequestWithUser = { user: { id: string }; requestId?: string; correlationId?: string };
const storedAds4uDraftOpenApi = {
  type: 'object' as const, additionalProperties: false,
  required: ['provider_product_id', 'source_fingerprint', 'market_id', 'platform_brand_id', 'unit_id', 'service_kind', 'quantity_step', 'price_basis_quantity'],
  properties: {
    provider_product_id: { type: 'string' as const, format: 'uuid' }, market_id: { type: 'string' as const, format: 'uuid' },
    source_fingerprint: { type: 'string' as const, pattern: '^[a-f0-9]{64}$' },
    platform_brand_id: { type: 'string' as const, format: 'uuid' }, unit_id: { type: 'string' as const, format: 'uuid' },
    service_kind: { type: 'string' as const, minLength: 1, maxLength: 80 },
    quantity_step: { type: 'integer' as const, minimum: 1, maximum: 1000000000 },
    price_basis_quantity: { type: 'integer' as const, minimum: 1, maximum: 1000000000 },
  },
};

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
  @Post('variants/:variantId/input-validation')
  @ApiParam({ name: 'variantId', schema: { type: 'string', format: 'uuid' } })
  @ApiBody({ required: true, schema: {
    type: 'object', additionalProperties: false, required: ['values'],
    properties: { quantity: { oneOf: [{ type: 'string' }, { type: 'number' }] }, values: configuredInputOpenApi },
  } })
  @ApiCreatedResponse({ schema: inputValidationResultOpenApi })
  validateInput(@Param('variantId') id: string, @Body() body: unknown) { return this.service.validateInput(id, body); }
  @Post('variants/:variantId/price-preview')
  @ApiParam({ name: 'variantId', schema: { type: 'string', format: 'uuid' } })
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      additionalProperties: false,
      required: ['quantity', 'currency_code'],
      properties: {
        quantity: { type: 'string', pattern: socialPricePreviewPatterns.quantity.source },
        currency_code: { type: 'string', pattern: socialPricePreviewPatterns.currency_code.source },
      },
    },
  })
  @ApiCreatedResponse({ schema: {
    type: 'object', additionalProperties: false, required: ['currency_code', 'quantity', 'price_basis_quantity', 'retail_minor'],
    properties: {
      currency_code: { type: 'string', pattern: socialPricePreviewPatterns.currency_code.source },
      quantity: { type: 'string', pattern: socialPricePreviewPatterns.quantity.source },
      price_basis_quantity: { type: 'integer', minimum: 1 }, retail_minor: { type: 'string', pattern: '^\\d+$' },
    },
  } })
  pricePreview(@Param('variantId') id: string, @Body() body: unknown) { return this.service.pricePreview(id, body); }

  @Get('admin/services') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiOkResponse({ schema: socialAdminListOpenApi })
  adminList(@Query() query: unknown) { return this.service.adminList(query); }
  @Get('admin/stored-ads4u/options') @Header('Cache-Control', 'private, no-store')
  @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  storedAds4uOptions(@Query(new ZodValidationPipe(storedAds4uOptionsQuery)) query: unknown) {
    return this.service.storedAds4uOptions(query);
  }
  @Get('admin/services/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminDetail(@Param('id') id: string) { return this.service.adminDetail(id); }
  @Post('admin/services') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: socialServiceCreateOpenApi })
  create(@Req() req: RequestWithUser, @Body() body: unknown) { return this.service.create(body, req.user.id, req.requestId, req.correlationId); }
  @Post('admin/services/from-stored-ads4u') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: storedAds4uDraftOpenApi })
  stageStoredAds4u(@Req() req: RequestWithUser, @Body() body: unknown) {
    return this.service.stageStoredAds4u(body, req.user.id, req.requestId, req.correlationId);
  }

  @Post('admin/services/from-stored-ads4u-batch') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: { type: 'object', additionalProperties: false, required: ['items'],
    properties: { items: { type: 'array', minItems: 2, maxItems: 20, items: storedAds4uDraftOpenApi } } } })
  stageStoredAds4uBatch(@Req() req: RequestWithUser, @Body() body: unknown) {
    return this.service.stageStoredAds4uBatch(body, req.user.id, req.requestId, req.correlationId);
  }
  @Patch('admin/services/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: socialServiceUpdateOpenApi })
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
  @ApiBody({ required: true, schema: socialVariantCreateOpenApi })
  createVariant(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.createVariant(id, body, req.user.id, req.requestId, req.correlationId); }
  @Patch('admin/variants/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: socialVariantUpdateOpenApi })
  updateVariant(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.updateVariant(id, body, req.user.id, req.requestId, req.correlationId); }
  @Post('admin/variants/:id/prices') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.pricing.manage')
  @ApiBody({ required: true, schema: socialVariantPriceOpenApi })
  setPrice(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.catalog.setPrice(id, body, req.user.id, req.requestId, req.correlationId); }
  @Get('admin/variants/:id/price-history') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.pricing.manage')
  priceHistory(@Param('id') id: string, @Query('page') page?: string, @Query('pageSize') pageSize?: string) { return this.catalog.priceHistory(id, page ? Number(page) : 1, pageSize ? Number(pageSize) : 25); }
  @Get('admin/variants/:id/provider-readiness') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.pricing.manage')
  providerReadiness(@Param('id') id: string) { return this.service.providerReadiness(id); }
  @Post('admin/variants/:id/provider-mappings') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: createProviderMappingOpenApi })
  providerMapping(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.createProviderMapping(id, body, req.user.id, req.requestId, req.correlationId); }
  @Patch('admin/provider-mappings/:id/status') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: updateProviderMappingStatusOpenApi })
  updateProviderMapping(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.updateProviderMapping(id, body, req.user.id, req.requestId, req.correlationId); }
  @Patch('admin/provider-mappings/:id/review') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: {
    type: 'object', additionalProperties: false,
    required: ['expected_product_version', 'expected_verification_state', 'verification_state', 'region_match', 'input_match'],
    properties: {
      expected_product_version: { type: 'integer', minimum: 1, maximum: 2147483646 },
      expected_verification_state: { type: 'string', enum: ['pending'] },
      verification_state: { type: 'string', enum: ['verified', 'rejected'] },
      region_match: { type: 'string', enum: ['exact', 'compatible', 'unknown', 'mismatch'] },
      input_match: { type: 'string', enum: ['exact', 'compatible', 'unknown', 'mismatch'] },
    },
  } })
  reviewProviderMapping(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) {
    return this.service.reviewStoredMapping(id, body, req.user.id, req.requestId, req.correlationId);
  }
}
