import { digitalVariantUpdateOpenApi } from '../catalog/domain-variant.openapi.js';
import { ApiBody, ApiCreatedResponse, ApiParam, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { utcDateTimeOpenApi } from '../../common/openapi-datetime.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { CatalogService } from '../catalog/catalog.service.js';
import { configuredInputOpenApi, inputValidationResultOpenApi } from '../catalog/input-validation.js';
import { digitalPriceCurrencyPattern, DigitalService, type DigitalType } from './digital.service.js';
import { affiliateOfferCreateBody, affiliateOfferStatusBody, affiliateOfferUpdateBody, affiliateProgramCreateBody, affiliateProgramUpdateBody } from './affiliate-openapi.js';

type RequestWithUser = { user: { id: string }; requestId?: string; correlationId?: string };
const digitalType = (value: string) => z.enum(['membership', 'mobile', 'prepaid']).parse(value) as DigitalType;

@Controller({ path: 'digital', version: '1' })
@ApiTags('Digital Membership, Mobile and Prepaid Services')
export class DigitalController {
  constructor(private readonly service: DigitalService, private readonly catalog: CatalogService) {}

  @Get('memberships') memberships(@Query() query: unknown) { return this.service.memberships(query); }
  @Get('memberships/brands') membershipBrands() { return this.service.membershipBrands(); }
  @Get('memberships/categories') membershipCategories() { return this.service.categories('membership'); }
  @Get('memberships/:id') membership(@Param('id') id: string) { return this.service.detail('membership', id); }
  @Get('memberships/:id/availability') membershipAvailability(@Param('id') id: string) { return this.service.availability('membership', id); }

  @Get('mobile/networks') networks() { return this.service.mobileNetworks(); }
  @Get('mobile/categories') mobileCategories() { return this.service.categories('mobile'); }
  @Get('mobile/products') mobileProducts(@Query() query: unknown) { return this.service.mobileProducts(query); }
  @Get('mobile/products/:id') mobileProduct(@Param('id') id: string) { return this.service.detail('mobile', id); }
  @Get('mobile/products/:id/availability') mobileAvailability(@Param('id') id: string) { return this.service.availability('mobile', id); }

  @Get('prepaid/brands') prepaidBrands() { return this.service.prepaidBrands(); }
  @Get('prepaid/categories') prepaidCategories() { return this.service.categories('prepaid'); }
  @Get('prepaid/cards') prepaidCards(@Query() query: unknown) { return this.service.prepaidCards(query); }
  @Get('prepaid/cards/:id') prepaidCard(@Param('id') id: string) { return this.service.detail('prepaid', id); }
  @Get('prepaid/cards/:id/availability') prepaidAvailability(@Param('id') id: string) { return this.service.availability('prepaid', id); }

  @Get('variants/:id/input-requirements') inputRequirements(@Param('id') id: string) { return this.service.inputRequirementsForAny(id); }
  @Post('variants/:id/input-validation')
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiBody({ required: true, schema: configuredInputOpenApi })
  @ApiCreatedResponse({ schema: inputValidationResultOpenApi })
  validateInput(@Param('id') id: string, @Body() body: unknown) { return this.service.validateInputForAny(id, body); }
  @Post('variants/:id/price-preview')
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiBody({ required: true, schema: {
    type: 'object', additionalProperties: false, required: ['currency_code'],
    properties: { currency_code: { type: 'string', pattern: digitalPriceCurrencyPattern.source } },
  } })
  @ApiCreatedResponse({ schema: {
    type: 'object', required: ['currency_code', 'retail_minor'],
    properties: { currency_code: { type: 'string' }, retail_minor: { type: 'string' } },
  } })
  pricePreview(@Param('id') id: string, @Body() body: unknown) { return this.service.pricePreviewForAny(id, body); }
  @Get('affiliate-offers') affiliateOffers(@Query() query: unknown) { return this.service.affiliateOffers(query); }

  @Get('admin/:type/products') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminProducts(@Param('type') type: string, @Query() query: unknown) { return this.service.listAdmin(digitalType(type), query); }
  @Get('admin/:type/products/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminProduct(@Param('type') type: string, @Param('id') id: string) { return this.service.adminDetail(digitalType(type), id); }
  @Post('admin/:type/products') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  createProduct(@Req() req: RequestWithUser, @Param('type') type: string, @Body() body: unknown) { return this.service.createProduct(digitalType(type), body, req.user.id, req.requestId, req.correlationId); }
  @Patch('admin/:type/products/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  updateProduct(@Req() req: RequestWithUser, @Param('type') type: string, @Param('id') id: string, @Body() body: unknown) { return this.service.updateProduct(digitalType(type), id, body, req.user.id, req.requestId, req.correlationId); }
  @Patch('admin/:type/products/:id/status') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  productStatus(@Req() req: RequestWithUser, @Param('type') type: string, @Param('id') id: string, @Body() body: { status: 'draft' | 'published' | 'archived' }) { return this.service.setProductStatus(digitalType(type), id, z.object({ status: z.enum(['draft', 'published', 'archived']) }).parse(body).status, req.user.id, req.requestId, req.correlationId); }
  @Post('admin/:type/products/:id/categories') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  linkCategory(@Req() req: RequestWithUser, @Param('type') type: string, @Param('id') id: string, @Body() body: unknown) { return this.service.linkCategory(digitalType(type), id, body, req.user.id, req.requestId, req.correlationId); }
  @Delete('admin/:type/products/:id/categories/:categoryId') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  unlinkCategory(@Req() req: RequestWithUser, @Param('type') type: string, @Param('id') id: string, @Param('categoryId') categoryId: string) { return this.service.unlinkCategory(digitalType(type), id, categoryId, req.user.id, req.requestId, req.correlationId); }
  @Post('admin/:type/products/:id/variants') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  createVariant(@Req() req: RequestWithUser, @Param('type') type: string, @Param('id') id: string, @Body() body: unknown) { return this.service.createVariant(digitalType(type), id, body, req.user.id, req.requestId, req.correlationId); }
  @Patch('admin/:type/variants/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: digitalVariantUpdateOpenApi })
  updateVariant(@Req() req: RequestWithUser, @Param('type') type: string, @Param('id') id: string, @Body() body: unknown) { return this.service.updateVariant(digitalType(type), id, body, req.user.id, req.requestId, req.correlationId); }
  @Post('admin/:type/variants/:id/prices') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.pricing.manage')
  setPrice(@Req() req: RequestWithUser, @Param('type') type: string, @Param('id') id: string, @Body() body: unknown) { return this.service.setPrice(digitalType(type), id, body, req.user.id, req.requestId, req.correlationId); }
  @Get('admin/:type/variants/:id/price-history') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.pricing.manage')
  priceHistory(@Param('type') type: string, @Param('id') id: string, @Query('page') page?: string, @Query('pageSize') pageSize?: string) { return this.catalog.priceHistory(id, page ? Number(page) : 1, pageSize ? Number(pageSize) : 25); }
  @Get('admin/variants/:id/provider-readiness') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.pricing.manage')
  providerReadiness(@Param('id') id: string) { return this.service.providerReadiness(id); }
  @Post('admin/variants/:id/provider-mappings') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  providerMapping(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.createProviderMapping(id, body, req.user.id, req.requestId, req.correlationId); }
  @Patch('admin/provider-mappings/:id/status') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  updateProviderMapping(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.updateProviderMapping(id, body, req.user.id, req.requestId, req.correlationId); }

  @Get('admin/variants/:id/stock-summary') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.inventory.manage')
  digitalStockSummary(@Param('id') id: string) { return this.service.stockSummary(id); }
  @Get('admin/variants/:id/stock') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.inventory.manage')
  digitalStock(@Param('id') id: string, @Query() query: unknown) { return this.service.stockList(id, query); }
  @Get('admin/variants/:id/inventory-movements') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.inventory.manage')
  inventoryMovements(@Param('id') id: string, @Query('page') page?: string, @Query('pageSize') pageSize?: string) { return this.service.inventoryMovements(id, page ? Number(page) : 1, pageSize ? Number(pageSize) : 25); }
  @Post('admin/variants/:id/stock/import') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.inventory.manage')
  @ApiBody({ required: true, schema: {
    type: 'object', additionalProperties: false, required: ['codes'],
    properties: {
      codes: {
        type: 'array', minItems: 1, maxItems: 100,
        items: { type: 'string', minLength: 1, maxLength: 512, writeOnly: true,
          pattern: '^(?=[\\s\\S]{1,512}(?![\\s\\S]))[^\\u0000-\\u001f\\u007f\\s](?:[^\\u0000-\\u001f\\u007f]*[^\\u0000-\\u001f\\u007f\\s])?(?![\\s\\S])' },
      },
      expires_at: utcDateTimeOpenApi,
    },
  } })
  importDigitalStock(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.importStock(id, body, req.user.id, req.requestId, req.correlationId); }
  @Patch('admin/stock/:inventoryItemId') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.inventory.manage')
  updateDigitalStock(@Req() req: RequestWithUser, @Param('inventoryItemId') id: string, @Body() body: unknown) { return this.service.updateStockState(id, body, req.user.id, req.requestId, req.correlationId); }

  @Get('admin/affiliate-programs') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  affiliatePrograms() { return this.service.affiliatePrograms(); }
  @Get('admin/affiliate-offers') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminAffiliateOffers(@Query() query: unknown) { return this.service.adminAffiliateOffers(query); }
  @Post('admin/affiliate-programs') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: affiliateProgramCreateBody })
  createAffiliateProgram(@Req() req: RequestWithUser, @Body() body: unknown) { return this.service.createAffiliateProgram(body, req.user.id, req.requestId, req.correlationId); }
  @Patch('admin/affiliate-programs/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: affiliateProgramUpdateBody })
  updateAffiliateProgram(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.updateAffiliateProgram(id, body, req.user.id, req.requestId, req.correlationId); }
  @Post('admin/affiliate-offers') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: affiliateOfferCreateBody })
  createAffiliateOffer(@Req() req: RequestWithUser, @Body() body: unknown) { return this.service.createAffiliateOffer(body, req.user.id, req.requestId, req.correlationId); }
  @Patch('admin/affiliate-offers/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: affiliateOfferUpdateBody })
  updateAffiliateOffer(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.updateAffiliateOffer(id, body, req.user.id, req.requestId, req.correlationId); }
  @Patch('admin/affiliate-offers/:id/status') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: affiliateOfferStatusBody })
  affiliateOfferStatus(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: { status: 'draft' | 'active' | 'inactive' }) { return this.service.setAffiliateOfferStatus(id, z.object({ status: z.enum(['draft', 'active', 'inactive']) }).parse(body).status, req.user.id, req.requestId, req.correlationId); }
}
