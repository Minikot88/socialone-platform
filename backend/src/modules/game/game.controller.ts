import { gamePackageUpdateOpenApi } from '../catalog/domain-variant.openapi.js';
import { ApiBody, ApiCreatedResponse, ApiParam, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { configuredInputOpenApi, inputValidationResultOpenApi } from '../catalog/input-validation.js';
import { GameService } from './game.service.js';
import { createProviderMappingOpenApi, updateProviderMappingStatusOpenApi } from '../integration/provider-mapping.openapi.js';

type RequestWithUser = { user: { id: string }; requestId?: string; correlationId?: string };

@Controller({ path: 'games', version: '1' })
@ApiTags('Game Top-up Catalog')
export class GameController {
  constructor(private readonly service: GameService) {}

  @Get() list(@Query() query: unknown) { return this.service.list(query); }
  @Get('featured') featured(@Query() query: unknown) { return this.service.list(query, true); }
  @Get('categories') categories() { return this.service.categories(); }
  @Get(':id') detail(@Param('id') id: string) { return this.service.detail(id); }
  @Get(':id/servers') servers(@Param('id') id: string) { return this.service.servers(id); }
  @Get(':id/availability') availability(@Param('id') id: string) { return this.service.gameAvailability(id); }
  @Get(':id/packages/:variantId') packageDetail(@Param('id') id: string, @Param('variantId') variantId: string) { return this.service.packageDetail(id, variantId); }
  @Get(':id/packages/:variantId/input-requirements') inputRequirements(@Param('id') id: string, @Param('variantId') variantId: string) { return this.service.packageInputRequirements(id, variantId); }
  @Get(':id/packages/:variantId/availability') packageAvailability(@Param('id') id: string, @Param('variantId') variantId: string) { return this.service.packageAvailability(id, variantId); }
  @Post(':id/packages/:variantId/input-validation')
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'variantId', schema: { type: 'string', format: 'uuid' } })
  @ApiBody({ required: true, schema: configuredInputOpenApi })
  @ApiCreatedResponse({ schema: inputValidationResultOpenApi })
  validateInput(@Param('id') id: string, @Param('variantId') variantId: string, @Body() body: unknown) { return this.service.validatePackageInput(id, variantId, body); }
  @Post(':id/servers/validate') validateServer(@Param('id') id: string, @Body() body: unknown) { return this.service.validateServerBody(id, body); }

  @Post() @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  create(@Req() req: RequestWithUser, @Body() body: unknown) { return this.service.createGame(body, req.user.id, req.requestId, req.correlationId); }

  @Get('admin/:id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminDetail(@Param('id') id: string) { return this.service.adminDetail(id); }

  @Get('admin') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  adminList(@Query() query: unknown) { return this.service.adminGames(query); }

  @Patch(':id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  update(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.updateGame(id, body, req.user.id, req.requestId, req.correlationId); }

  @Delete(':id') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  archive(@Req() req: RequestWithUser, @Param('id') id: string) { return this.service.archive(id, req.user.id, req.requestId, req.correlationId); }

  @Post(':id/servers') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  createServer(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.createServer(id, body, req.user.id, req.requestId, req.correlationId); }

  @Patch('servers/:serverId') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  updateServer(@Req() req: RequestWithUser, @Param('serverId') id: string, @Body() body: unknown) { return this.service.updateServer(id, body, req.user.id, req.requestId, req.correlationId); }

  @Post(':id/packages') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  createPackage(@Req() req: RequestWithUser, @Param('id') id: string, @Body() body: unknown) { return this.service.createPackage(id, body, req.user.id, req.requestId, req.correlationId); }

  @Patch('packages/:variantId') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: gamePackageUpdateOpenApi })
  updatePackage(@Req() req: RequestWithUser, @Param('variantId') id: string, @Body() body: unknown) { return this.service.updatePackage(id, body, req.user.id, req.requestId, req.correlationId); }

  @Get('admin/packages/:variantId/provider-readiness') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  providerReadiness(@Param('variantId') id: string) { return this.service.providerReadiness(id); }

  @Post('packages/:variantId/provider-mappings') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: createProviderMappingOpenApi })
  createProviderMapping(@Req() req: RequestWithUser, @Param('variantId') id: string, @Body() body: unknown) { return this.service.createProviderMapping(id, body, req.user.id, req.requestId, req.correlationId); }

  @Patch('provider-mappings/:mappingId/status') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.manage')
  @ApiBody({ required: true, schema: updateProviderMappingStatusOpenApi })
  updateProviderMapping(@Req() req: RequestWithUser, @Param('mappingId') id: string, @Body() body: unknown) { return this.service.updateProviderMapping(id, body, req.user.id, req.requestId, req.correlationId); }

  @Post('packages/:variantId/prices') @UseGuards(SessionAuthGuard, PermissionGuard) @RequirePermissions('catalog.pricing.manage')
  setPackagePrice(@Req() req: RequestWithUser, @Param('variantId') id: string, @Body() body: unknown) { return this.service.packagePrice(id, body, req.user.id, req.requestId, req.correlationId); }
}
