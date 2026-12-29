import { ApiBody, ApiQuery, ApiTags, type SchemaObject } from '@nestjs/swagger';
import { utcDateTimeOpenApi } from '../../common/openapi-datetime.js';
import { Body, Controller, Delete, Get, Header, Headers, Param, Patch, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { activeListingReportStatuses, listingReportDecisionStatuses, listingReportQueryStatuses, MarketplaceService, storedListingStatuses } from './marketplace.service.js';

type MarketplaceRequest = { user: { id: string }; requestId?: string; correlationId?: string };
type RedirectReply = { header(name: string, value: string): RedirectReply; redirect(url: string, code?: number): unknown };

const uuid = { type: 'string', format: 'uuid' };
const safeProperties = {
  type: 'object',
  description: 'Keys must start with a letter, use only letters, digits, underscores or hyphens, and contain at most 64 characters. Private or credential-related keys are rejected.',
  additionalProperties: { oneOf: [{ type: 'string', maxLength: 500 }, { type: 'number' }, { type: 'boolean' }] },
};
const listingProperties = {
  game_id: { ...uuid, description: 'Published game identifier.' },
  title: { type: 'string', minLength: 4, maxLength: 180, description: 'Plain text, measured after trimming.' },
  description: { type: 'string', minLength: 20, maxLength: 8000, description: 'Plain text, measured after trimming.' },
  asking_price_minor: { type: 'string', pattern: '^[1-9]\\d{0,14}$' },
  currency_code: { type: 'string', pattern: '^[A-Z]{3}$' },
  policy_accepted: { type: 'boolean', enum: [true] },
  rank: { type: 'string', maxLength: 80, description: 'Trimmed before validation.' },
  level: { type: 'integer', minimum: 1, maximum: 100000 },
  region_code: { type: 'string', maxLength: 32, description: 'Trimmed before validation.' },
  features: safeProperties,
};
const gearProperties = {
  market_id: uuid, brand_id: uuid, manufacturer_brand_id: uuid,
  slug: { type: 'string', pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$', maxLength: 160 },
  name: { type: 'string', minLength: 1, maxLength: 240, description: 'Measured after trimming.' },
  description: { type: 'string', maxLength: 10000 },
  status: { type: 'string', enum: ['draft', 'published', 'archived'] },
  specifications: safeProperties,
  warranty_months: { type: 'integer', minimum: 0, maximum: 1200 },
  featured: { type: 'boolean' },
};
const marketBody = (properties: NonNullable<SchemaObject['properties']>, required?: string[]): SchemaObject => ({
  type: 'object', properties, ...(required ? { required } : {}), additionalProperties: false,
});
const createListingBody = marketBody(
  { ...listingProperties, features: { ...safeProperties, default: {} } },
  ['game_id', 'title', 'description', 'asking_price_minor', 'currency_code', 'policy_accepted'],
);
const updateListingBody = { ...marketBody(listingProperties), minProperties: 1 };
const listingReportBody = marketBody({
  reason_code: { type: 'string', enum: ['scam', 'prohibited', 'misleading', 'duplicate', 'unsafe_contact', 'other'] },
  details: { type: 'string', maxLength: 2000, description: 'Plain text, measured after trimming.' },
}, ['reason_code']);
const listingReportDecisionStatus = { type: 'string', enum: [...listingReportDecisionStatuses] };
const listingReportDecisionBody: SchemaObject = {
  oneOf: [
    marketBody({ status: listingReportDecisionStatus }, ['status']),
    marketBody({
      status: listingReportDecisionStatus,
      expected_status: { type: 'string', enum: [...activeListingReportStatuses] },
      expected_updated_at: utcDateTimeOpenApi,
    }, ['status', 'expected_status', 'expected_updated_at']),
  ],
};
const listingImageBody = marketBody({
  asset_id: { ...uuid, description: 'An existing public, clean and approved image asset.' },
  sort_order: { type: 'integer', minimum: 0, maximum: 100, default: 0 },
}, ['asset_id']);
const listingContactValue = { type: 'string', minLength: 3, maxLength: 500 };
const publicHttpsDescription = 'Public HTTPS URL without embedded credentials. Raw IP addresses and local or internal hostname suffixes are rejected.';
const listingContactBody: SchemaObject = {
  oneOf: [
    marketBody({
      channel: { type: 'string', enum: ['website', 'discord', 'telegram'] },
      value: { ...listingContactValue, format: 'uri', description: `${publicHttpsDescription} Measured after trimming.` },
    }, ['channel', 'value']),
    marketBody({
      channel: { type: 'string', enum: ['email'] },
      value: { ...listingContactValue, pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$', description: 'Email address, measured after trimming.' },
    }, ['channel', 'value']),
  ],
};
const listingModerationBody = marketBody({
  status: {
    type: 'string', enum: ['draft', 'review', 'pending_review', 'published', 'unpublished', 'rejected', 'archived'],
    description: 'Pending review maps to review and unpublished maps to draft. Publication requires a review or published listing, accepted policy, a valid asking price and a moderator-verified public contact.',
  },
  reason: { type: 'string', maxLength: 500, description: 'Measured after trimming.' },
  row_version: { type: 'integer', minimum: 1, maximum: 2147483647, description: 'If supplied, a stale listing version is rejected before moderation.' },
}, ['status']);
const createGearBody = marketBody({
  ...gearProperties,
  slug: { ...gearProperties.slug, maxLength: 115, description: 'The Catalog canonical identifier prefixes this slug with gear:.' },
  status: { ...gearProperties.status, default: 'draft' },
  specifications: { ...safeProperties, default: {} },
  featured: { ...gearProperties.featured, default: false },
}, ['market_id', 'slug', 'name']);
const updateGearBody = marketBody(gearProperties);
const gearOfferBody = marketBody({
  program_id: uuid,
  destination_url: { type: 'string', format: 'uri', maxLength: 2048, description: publicHttpsDescription },
  valid_from: utcDateTimeOpenApi,
  valid_until: { ...utcDateTimeOpenApi, description: `${utcDateTimeOpenApi.description} Must follow valid_from.` },
  commission_rate: { type: 'string', pattern: '^(0(\\.\\d{1,5})?|1(\\.0{1,5})?)$' },
  status: { type: 'string', enum: ['draft', 'active', 'inactive'], default: 'draft', description: 'An active offer requires an active affiliate program.' },
}, ['program_id', 'destination_url', 'valid_from']);

@Controller({ path: 'marketplace', version: '1' })
@ApiTags('Marketplace Classifieds and Gaming Gear')
export class MarketplaceController {
  constructor(private readonly service: MarketplaceService) {}

  @Get('listings/categories') listingCategories() { return this.service.listingCategories(); }
  @Get('listings/homepage') homepageListings() { return this.service.homepageListings(); }
  @Get('listings') listings(@Query() query: unknown) { return this.service.listings(query); }
  @Get('listings/:id') listing(@Param('id') id: string) { return this.service.listingDetail(id); }
  @Get('gear/categories') gearCategories() { return this.service.gearCategories(); }
  @Get('gear/brands') gearBrands() { return this.service.gearBrands(); }
  @Get('gear/featured') featuredGear() { return this.service.featuredGear(); }
  @Get('gear') gear(@Query() query: unknown) { return this.service.gear(query); }
  @Get('gear/:id') gearDetail(@Param('id') id: string) { return this.service.gearDetail(id); }
  @Get('gear/:productId/offers') gearOffers(@Param('productId') productId: string) { return this.service.gearOffers(productId); }
  @Get('gear/:productId/offers/:offerId/redirect') async affiliateRedirect(@Param('productId') productId: string, @Param('offerId') offerId: string, @Headers('referer') referer: string | undefined, @Res() reply: RedirectReply) {
    const destination = await this.service.affiliateRedirect(productId, offerId, referer);
    return reply.header('cache-control', 'no-store').header('referrer-policy', 'no-referrer').redirect(destination, 302);
  }

  @Get('me/listings') @UseGuards(SessionAuthGuard)
  myListings(@Req() req: MarketplaceRequest, @Query() query: unknown) { return this.service.myListings(req.user.id, query); }
  @Post('listings') @UseGuards(SessionAuthGuard)
  @ApiBody({ required: true, schema: createListingBody })
  createListing(@Req() req: MarketplaceRequest, @Body() body: unknown) { return this.service.createListing(body, req.user.id, req.requestId, req.correlationId); }
  @Patch('listings/:id') @UseGuards(SessionAuthGuard)
  @ApiBody({ required: true, schema: updateListingBody })
  updateOwnListing(@Req() req: MarketplaceRequest, @Param('id') id: string, @Body() body: unknown) { return this.service.updateOwnListing(id, body, req.user.id, req.requestId, req.correlationId); }
  @Post('listings/:id/submit') @UseGuards(SessionAuthGuard)
  submitListing(@Req() req: MarketplaceRequest, @Param('id') id: string) { return this.service.setOwnListingStatus(id, 'pending_review', req.user.id, req.requestId, req.correlationId); }
  @Post('listings/:id/unpublish') @UseGuards(SessionAuthGuard)
  unpublishListing(@Req() req: MarketplaceRequest, @Param('id') id: string) { return this.service.setOwnListingStatus(id, 'unpublished', req.user.id, req.requestId, req.correlationId); }
  @Post('listings/:id/archive') @UseGuards(SessionAuthGuard)
  archiveListing(@Req() req: MarketplaceRequest, @Param('id') id: string) { return this.service.setOwnListingStatus(id, 'archived', req.user.id, req.requestId, req.correlationId); }
  @Post('listings/:id/reports') @UseGuards(SessionAuthGuard)
  @ApiBody({ required: true, schema: listingReportBody })
  reportListing(@Req() req: MarketplaceRequest, @Param('id') id: string, @Body() body: unknown) { return this.service.reportListing(id, body, req.user.id, req.requestId, req.correlationId); }
  @Get('listings/:id/images') @UseGuards(SessionAuthGuard)
  ownImages(@Req() req: MarketplaceRequest, @Param('id') id: string) { return this.service.ownImages(id, req.user.id); }
  @Post('listings/:id/images') @UseGuards(SessionAuthGuard)
  @ApiBody({ required: true, schema: listingImageBody })
  addOwnImage(@Req() req: MarketplaceRequest, @Param('id') id: string, @Body() body: unknown) { return this.service.addOwnImage(id, body, req.user.id, req.requestId, req.correlationId); }
  @Delete('listings/:id/images/:imageId') @UseGuards(SessionAuthGuard)
  removeOwnImage(@Req() req: MarketplaceRequest, @Param('id') id: string, @Param('imageId') imageId: string) { return this.service.removeOwnImage(id, imageId, req.user.id, req.requestId, req.correlationId); }
  @Get('listings/:id/contacts') @UseGuards(SessionAuthGuard)
  ownContacts(@Req() req: MarketplaceRequest, @Param('id') id: string) { return this.service.ownContacts(id, req.user.id); }
  @Post('listings/:id/contacts') @UseGuards(SessionAuthGuard)
  @ApiBody({ required: true, schema: listingContactBody })
  addOwnContact(@Req() req: MarketplaceRequest, @Param('id') id: string, @Body() body: unknown) { return this.service.addOwnContact(id, body, req.user.id, req.requestId, req.correlationId); }
  @Delete('listings/:id/contacts/:contactId') @UseGuards(SessionAuthGuard)
  deactivateOwnContact(@Req() req: MarketplaceRequest, @Param('id') id: string, @Param('contactId') contactId: string) { return this.service.deactivateOwnContact(id, contactId, req.user.id, req.requestId, req.correlationId); }

  @Get('admin/listings') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiQuery({ name: 'status', required: false, enum: [...storedListingStatuses] })
  adminListings(@Query() query: unknown) { return this.service.adminListings(query); }
  @Get('admin/listings/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminListingDetail(@Param('id') id: string) { return this.service.adminListingDetail(id); }
  @Patch('admin/listings/:id/moderation') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: listingModerationBody })
  moderateListing(@Req() req: MarketplaceRequest, @Param('id') id: string, @Body() body: unknown) { return this.service.moderateListing(id, body, req.user.id, req.requestId, req.correlationId); }
  @Get('admin/listing-reports') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiQuery({ name: 'status', required: false, enum: [...listingReportQueryStatuses] })
  listingReports(@Query() query: unknown) { return this.service.adminReports(query); }
  @Get('admin/listing-reports/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @Header('Cache-Control', 'private, no-store')
  listingReportStatus(@Param('id') id: string) { return this.service.adminReportStatus(id); }
  @Patch('admin/listing-reports/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: listingReportDecisionBody })
  resolveListingReport(@Req() req: MarketplaceRequest, @Param('id') id: string, @Body() body: unknown) { return this.service.resolveReport(id, body, req.user.id, req.requestId, req.correlationId); }
  @Post('admin/listing-contacts/:id/verify') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  verifyListingContact(@Req() req: MarketplaceRequest, @Param('id') id: string) { return this.service.verifyContact(id, req.user.id, req.requestId, req.correlationId); }
  @Get('admin/listing-contacts/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminListingContact(@Req() req: MarketplaceRequest, @Param('id') id: string) { return this.service.adminContact(id, req.user.id, req.requestId, req.correlationId); }
  @Post('admin/gear') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: createGearBody })
  createGear(@Req() req: MarketplaceRequest, @Body() body: unknown) { return this.service.createGear(body, req.user.id, req.requestId, req.correlationId); }
  @Get('admin/gear') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminGearList(@Query() query: unknown) { return this.service.adminGearList(query); }
  @Get('admin/gear/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminGear(@Param('id') id: string) { return this.service.adminGear(id); }
  @Patch('admin/gear/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: updateGearBody })
  updateGear(@Req() req: MarketplaceRequest, @Param('id') id: string, @Body() body: unknown) { return this.service.updateGear(id, body, req.user.id, req.requestId, req.correlationId); }
  @Post('admin/gear/:id/offers') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: gearOfferBody })
  addGearOffer(@Req() req: MarketplaceRequest, @Param('id') id: string, @Body() body: unknown) { return this.service.addGearOffer(id, body, req.user.id, req.requestId, req.correlationId); }
  @Get('admin/affiliate-report') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  affiliateReport(@Query() query: unknown) { return this.service.affiliateReport(query); }
}
