import { ApiTags } from '@nestjs/swagger';
import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { MarketplaceService } from './marketplace.service.js';

type MarketplaceRequest = { user: { id: string }; requestId?: string; correlationId?: string };
type RedirectReply = { header(name: string, value: string): RedirectReply; redirect(url: string, code?: number): unknown };

@Controller({ path: 'marketplace', version: '1' })
@ApiTags('Marketplace Classifieds and Gaming Gear')
export class MarketplaceController {
  constructor(private readonly service: MarketplaceService) {}

  @Get('listings/categories') listingCategories() { return this.service.listingCategories(); }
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
  createListing(@Req() req: MarketplaceRequest, @Body() body: unknown) { return this.service.createListing(body, req.user.id, req.requestId, req.correlationId); }
  @Patch('listings/:id') @UseGuards(SessionAuthGuard)
  updateOwnListing(@Req() req: MarketplaceRequest, @Param('id') id: string, @Body() body: unknown) { return this.service.updateOwnListing(id, body, req.user.id, req.requestId, req.correlationId); }
  @Post('listings/:id/submit') @UseGuards(SessionAuthGuard)
  submitListing(@Req() req: MarketplaceRequest, @Param('id') id: string) { return this.service.setOwnListingStatus(id, 'pending_review', req.user.id, req.requestId, req.correlationId); }
  @Post('listings/:id/unpublish') @UseGuards(SessionAuthGuard)
  unpublishListing(@Req() req: MarketplaceRequest, @Param('id') id: string) { return this.service.setOwnListingStatus(id, 'unpublished', req.user.id, req.requestId, req.correlationId); }
  @Post('listings/:id/archive') @UseGuards(SessionAuthGuard)
  archiveListing(@Req() req: MarketplaceRequest, @Param('id') id: string) { return this.service.setOwnListingStatus(id, 'archived', req.user.id, req.requestId, req.correlationId); }
  @Post('listings/:id/reports') @UseGuards(SessionAuthGuard)
  reportListing(@Req() req: MarketplaceRequest, @Param('id') id: string, @Body() body: unknown) { return this.service.reportListing(id, body, req.user.id, req.requestId, req.correlationId); }
  @Get('listings/:id/images') @UseGuards(SessionAuthGuard)
  ownImages(@Req() req: MarketplaceRequest, @Param('id') id: string) { return this.service.ownImages(id, req.user.id); }
  @Post('listings/:id/images') @UseGuards(SessionAuthGuard)
  addOwnImage(@Req() req: MarketplaceRequest, @Param('id') id: string, @Body() body: unknown) { return this.service.addOwnImage(id, body, req.user.id, req.requestId, req.correlationId); }
  @Delete('listings/:id/images/:imageId') @UseGuards(SessionAuthGuard)
  removeOwnImage(@Req() req: MarketplaceRequest, @Param('id') id: string, @Param('imageId') imageId: string) { return this.service.removeOwnImage(id, imageId, req.user.id, req.requestId, req.correlationId); }
  @Get('listings/:id/contacts') @UseGuards(SessionAuthGuard)
  ownContacts(@Req() req: MarketplaceRequest, @Param('id') id: string) { return this.service.ownContacts(id, req.user.id); }
  @Post('listings/:id/contacts') @UseGuards(SessionAuthGuard)
  addOwnContact(@Req() req: MarketplaceRequest, @Param('id') id: string, @Body() body: unknown) { return this.service.addOwnContact(id, body, req.user.id, req.requestId, req.correlationId); }
  @Delete('listings/:id/contacts/:contactId') @UseGuards(SessionAuthGuard)
  deactivateOwnContact(@Req() req: MarketplaceRequest, @Param('id') id: string, @Param('contactId') contactId: string) { return this.service.deactivateOwnContact(id, contactId, req.user.id, req.requestId, req.correlationId); }

  @Get('admin/listings') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminListings(@Query() query: unknown) { return this.service.adminListings(query); }
  @Get('admin/listings/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminListingDetail(@Param('id') id: string) { return this.service.adminListingDetail(id); }
  @Patch('admin/listings/:id/moderation') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  moderateListing(@Req() req: MarketplaceRequest, @Param('id') id: string, @Body() body: unknown) { return this.service.moderateListing(id, body, req.user.id, req.requestId, req.correlationId); }
  @Get('admin/listing-reports') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  listingReports(@Query() query: unknown) { return this.service.adminReports(query); }
  @Patch('admin/listing-reports/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  resolveListingReport(@Req() req: MarketplaceRequest, @Param('id') id: string, @Body() body: unknown) { return this.service.resolveReport(id, body, req.user.id, req.requestId, req.correlationId); }
  @Post('admin/listing-contacts/:id/verify') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  verifyListingContact(@Req() req: MarketplaceRequest, @Param('id') id: string) { return this.service.verifyContact(id, req.user.id, req.requestId, req.correlationId); }
  @Get('admin/listing-contacts/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminListingContact(@Req() req: MarketplaceRequest, @Param('id') id: string) { return this.service.adminContact(id, req.user.id, req.requestId, req.correlationId); }
  @Post('admin/gear') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  createGear(@Req() req: MarketplaceRequest, @Body() body: unknown) { return this.service.createGear(body, req.user.id, req.requestId, req.correlationId); }
  @Get('admin/gear') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminGearList(@Query() query: unknown) { return this.service.adminGearList(query); }
  @Get('admin/gear/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminGear(@Param('id') id: string) { return this.service.adminGear(id); }
  @Patch('admin/gear/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  updateGear(@Req() req: MarketplaceRequest, @Param('id') id: string, @Body() body: unknown) { return this.service.updateGear(id, body, req.user.id, req.requestId, req.correlationId); }
  @Post('admin/gear/:id/offers') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  addGearOffer(@Req() req: MarketplaceRequest, @Param('id') id: string, @Body() body: unknown) { return this.service.addGearOffer(id, body, req.user.id, req.requestId, req.correlationId); }
  @Get('admin/affiliate-report') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  affiliateReport(@Query() query: unknown) { return this.service.affiliateReport(query); }
}
