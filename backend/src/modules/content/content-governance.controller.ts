import { ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { ContentGovernanceService } from './content-governance.service.js';

type AdminRequest = { user: { id: string }; requestId?: string; correlationId?: string };

@Controller({ path: 'content', version: '1' })
@ApiTags('SEO and legal content')
export class ContentGovernanceController {
  constructor(private readonly service: ContentGovernanceService) {}

  @Get('seo')
  seo(@Query() query: unknown) { return this.service.publicSeo(query); }

  @Get('seo/sitemap')
  sitemap(@Query() query: unknown) { return this.service.sitemap(query); }

  @Get('legal/:code')
  legal(@Param('code') code: string, @Query() query: unknown) { return this.service.publicLegal(code, query); }

  @Get('admin/seo')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.read')
  adminSeo(@Query() query: unknown) { return this.service.adminSeo(query); }

  @Post('admin/seo')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.update')
  createSeo(@Req() request: AdminRequest, @Body() body: unknown) {
    return this.service.createSeo(body, request.user.id, request.requestId, request.correlationId);
  }

  @Patch('admin/seo/:id')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.update')
  updateSeo(@Req() request: AdminRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.service.updateSeo(id, body, request.user.id, request.requestId, request.correlationId);
  }

  @Get('admin/legal')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.read')
  adminLegal() { return this.service.adminLegal(); }

  @Post('admin/legal')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.update')
  createLegalDocument(@Req() request: AdminRequest, @Body() body: unknown) {
    return this.service.createLegalDocument(body, request.user.id, request.requestId, request.correlationId);
  }

  @Patch('admin/legal/:documentId')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.update')
  updateLegalDocument(@Req() request: AdminRequest, @Param('documentId') documentId: string, @Body() body: unknown) {
    return this.service.updateLegalDocument(documentId, body, request.user.id, request.requestId, request.correlationId);
  }

  @Post('admin/legal/:documentId/versions')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.update')
  createLegalVersion(@Req() request: AdminRequest, @Param('documentId') documentId: string, @Body() body: unknown) {
    return this.service.createLegalVersion(documentId, body, request.user.id, request.requestId, request.correlationId);
  }

  @Patch('admin/legal/versions/:id')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('system.settings.update')
  updateLegalVersion(@Req() request: AdminRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.service.updateLegalVersion(id, body, request.user.id, request.requestId, request.correlationId);
  }
}
