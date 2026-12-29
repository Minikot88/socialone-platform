import { Body, Controller, Header, Param, Patch, Req, UseGuards } from '@nestjs/common';
import { ApiBody } from '@nestjs/swagger';
import { z } from 'zod';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { AuditService } from '../audit/audit.service.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { changeStoredProviderMapping } from './stored-provider-mapping-admin.js';

const providerCode = z.enum(['rexzy', 'ads4u', 'byshop']);
const version = { type: 'integer' as const, minimum: 1, maximum: 2_147_483_646 };
const match = { type: 'string' as const, enum: ['exact', 'compatible', 'unknown', 'mismatch'] };
type RequestWithUser = { user: { id: string }; requestId?: string; correlationId?: string };

@Controller({ path: 'admin/providers', version: '1' })
@UseGuards(SessionAuthGuard, PermissionGuard)
@RequirePermissions('catalog.manage')
export class StoredProviderMappingController {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  @Patch(':code/mappings/:id/review') @Header('Cache-Control', 'private, no-store')
  @ApiBody({ required: true, schema: { type: 'object', additionalProperties: false,
    required: ['expected_product_version', 'expected_verification_state', 'verification_state', 'region_match', 'input_match'],
    properties: { expected_product_version: version, expected_verification_state: { type: 'string', enum: ['pending'] },
      verification_state: { type: 'string', enum: ['verified', 'rejected'] }, region_match: match, input_match: match } } })
  review(@Param('code', new ZodValidationPipe(providerCode)) code: z.infer<typeof providerCode>,
    @Param('id') id: string, @Body() body: unknown, @Req() req: RequestWithUser) {
    return changeStoredProviderMapping(this.prisma, this.audit, code, id, 'review', body, req.user.id, req.requestId, req.correlationId);
  }

  @Patch(':code/mappings/:id/activation') @Header('Cache-Control', 'private, no-store')
  @ApiBody({ required: true, schema: { type: 'object', additionalProperties: false,
    required: ['expected_product_version', 'expected_active', 'active'],
    properties: { expected_product_version: version, expected_active: { type: 'boolean' }, active: { type: 'boolean' } } } })
  activation(@Param('code', new ZodValidationPipe(providerCode)) code: z.infer<typeof providerCode>,
    @Param('id') id: string, @Body() body: unknown, @Req() req: RequestWithUser) {
    return changeStoredProviderMapping(this.prisma, this.audit, code, id, 'activation', body, req.user.id, req.requestId, req.correlationId);
  }
}
