import { ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { MembershipsService } from './memberships.service.js';

type AuthenticatedRequest = { user: { id: string }; requestId?: string; correlationId?: string };

@Controller({ path: 'memberships', version: '1' })
@ApiTags('Loyalty, referrals and daily check-in')
export class MembershipsController {
  constructor(private readonly service: MembershipsService) {}

  @Get('loyalty/me')
  @UseGuards(SessionAuthGuard)
  loyalty(@Req() request: AuthenticatedRequest) { return this.service.loyalty(request.user.id); }

  @Get('referrals/me')
  @UseGuards(SessionAuthGuard)
  referrals(@Req() request: AuthenticatedRequest) { return this.service.referrals(request.user.id); }

  @Post('referrals/code')
  @UseGuards(SessionAuthGuard)
  referralCode(@Req() request: AuthenticatedRequest) {
    return this.service.referralCode(request.user.id, request.requestId, request.correlationId);
  }

  @Post('referrals/attribute')
  @UseGuards(SessionAuthGuard)
  attributeReferral(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.service.attributeReferral(request.user.id, body, request.requestId, request.correlationId);
  }

  @Get('check-ins/me')
  @UseGuards(SessionAuthGuard)
  checkIns(@Req() request: AuthenticatedRequest) { return this.service.checkIns(request.user.id); }

  @Post('check-ins')
  @UseGuards(SessionAuthGuard)
  checkIn(@Req() request: AuthenticatedRequest) {
    return this.service.checkIn(request.user.id, request.requestId, request.correlationId);
  }

  @Get('admin/loyalty/programs')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.read')
  loyaltyPrograms() { return this.service.loyaltyPrograms(); }

  @Post('admin/loyalty/programs')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.update')
  createLoyaltyProgram(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.service.createLoyaltyProgram(body, request.user.id, request.requestId, request.correlationId);
  }

  @Patch('admin/loyalty/programs/:id')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.update')
  updateLoyaltyProgram(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.service.updateLoyaltyProgram(id, body, request.user.id, request.requestId, request.correlationId);
  }

  @Post('admin/loyalty/programs/:programId/tiers')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.update')
  createTier(@Req() request: AuthenticatedRequest, @Param('programId') programId: string, @Body() body: unknown) {
    return this.service.createTier(programId, body, request.user.id, request.requestId, request.correlationId);
  }

  @Patch('admin/loyalty/tiers/:id')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.update')
  updateTier(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.service.updateTier(id, body, request.user.id, request.requestId, request.correlationId);
  }

  @Get('admin/loyalty/accounts/:id/history')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.read')
  tierHistory(@Param('id') id: string) { return this.service.tierHistory(id); }

  @Get('admin/loyalty/accounts/:accountId/tiers/:tierId/qualification')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.read')
  previewTierQualification(@Param('accountId') accountId: string, @Param('tierId') tierId: string) {
    return this.service.previewTierQualification(accountId, tierId);
  }

  @Patch('admin/loyalty/accounts/:accountId/tiers/:tierId/qualification')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.update')
  applyTierQualification(@Req() request: AuthenticatedRequest, @Param('accountId') accountId: string, @Param('tierId') tierId: string, @Body() body: unknown) {
    return this.service.applyTierQualification(accountId, tierId, body, request.user.id, request.requestId, request.correlationId);
  }

  @Get('admin/referrals')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.read')
  adminReferrals(@Query() query: unknown) { return this.service.adminReferrals(query); }

  @Get('admin/check-ins/programs')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.read')
  checkInPrograms() { return this.service.checkInPrograms(); }

  @Post('admin/check-ins/programs')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.update')
  createCheckInProgram(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    return this.service.createCheckInProgram(body, request.user.id, request.requestId, request.correlationId);
  }

  @Patch('admin/check-ins/programs/:id')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.update')
  updateCheckInProgram(@Req() request: AuthenticatedRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.service.updateCheckInProgram(id, body, request.user.id, request.requestId, request.correlationId);
  }
}
