import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { paginationQuerySchema } from '@socialone/contracts';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { MasterDataService } from './master-data.service.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';

type AdminRequest = { user: { id: string }; requestId?: string; correlationId?: string };

@Controller({ path: 'master-data', version: '1' })
export class MasterDataController {
  constructor(private readonly service: MasterDataService) {}

  @Get(':resource')
  list(@Param('resource') resource: string, @Query(new ZodValidationPipe(paginationQuerySchema)) query: { page: number; pageSize: number }) {
    return this.service.list(resource, query.page, query.pageSize);
  }

  @Post(':resource')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('master.data.manage')
  create(@Req() request: AdminRequest, @Param('resource') resource: string, @Body() body: unknown) {
    return this.service.create(resource, body, request.user.id, request.requestId, request.correlationId);
  }

  @Patch(':resource/:id')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('master.data.manage')
  update(@Req() request: AdminRequest, @Param('resource') resource: string, @Param('id') id: string, @Body() body: unknown) {
    return this.service.update(resource, id, body, request.user.id, request.requestId, request.correlationId);
  }

  @Delete(':resource/:id')
  @UseGuards(SessionAuthGuard, PermissionGuard)
  @RequirePermissions('master.data.manage')
  archive(@Req() request: AdminRequest, @Param('resource') resource: string, @Param('id') id: string) {
    return this.service.archive(resource, id, request.user.id, request.requestId, request.correlationId);
  }
}
