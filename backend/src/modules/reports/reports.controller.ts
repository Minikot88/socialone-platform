import { Controller, ForbiddenException, Get, Header, Param, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { AuthorizationService } from '../access-control/authorization.service.js';
import { REPORT_SCOPES, ReportsService, type ReportScope } from './reports.service.js';

type RequestUser = { user: { id: string } };
const querySchema = z.object({ from: z.string().datetime(), to: z.string().datetime(), page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(500).default(25), status: z.string().trim().max(40).optional(), q: z.string().trim().max(120).optional(), sort: z.enum(['asc', 'desc']).default('desc') }).strict();
const scopeSchema = z.enum(REPORT_SCOPES);

@Controller({ path: 'reports', version: '1' })
@ApiTags('Administration and Reports')
@UseGuards(SessionAuthGuard, PermissionGuard)
export class ReportsController {
  constructor(private readonly reports: ReportsService, private readonly authorization: AuthorizationService) {}

  private async authorizeScope(userId: string, scope: ReportScope) {
    const permission = scope === 'payments' ? 'finance.payments.read' : scope === 'wallets' ? 'finance.wallets.read' : scope === 'refunds' ? 'finance.refunds.read' : scope === 'audit' ? 'audit.read' : scope === 'affiliates' ? 'marketplace.affiliates.read' : 'reports.read';
    if (!(await this.authorization.hasPermission(userId, permission))) throw new ForbiddenException('Report permission required');
  }

  @Get('admin/:scope') @RequirePermissions('reports.read')
  async report(@Req() req: RequestUser, @Param('scope', new ZodValidationPipe(scopeSchema)) scope: ReportScope, @Query(new ZodValidationPipe(querySchema)) query: z.infer<typeof querySchema>) {
    await this.authorizeScope(req.user.id, scope);
    return this.reports.report(scope, query);
  }

  @Get('admin/:scope/export.csv') @Header('Content-Type', 'text/csv; charset=utf-8') @RequirePermissions('reports.export')
  async export(@Req() req: RequestUser, @Param('scope', new ZodValidationPipe(scopeSchema)) scope: ReportScope, @Query(new ZodValidationPipe(querySchema)) query: z.infer<typeof querySchema>) {
    await this.authorizeScope(req.user.id, scope);
    return this.reports.exportCsv(req.user.id, scope, query);
  }
}
