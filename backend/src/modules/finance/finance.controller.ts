import { Body, Controller, ForbiddenException, Get, NotFoundException, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { RequirePermissions } from '../access-control/permission.decorator.js';
import { PermissionGuard } from '../access-control/permission.guard.js';
import { AuthorizationService } from '../access-control/authorization.service.js';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { FinanceService } from './finance.service.js';
import { LedgerService } from './ledger.service.js';
import { WalletOperationsService } from './wallet-operations.service.js';

type FinanceRequest = { user: { id: string; sessionId: string } };
const entityIdPipe = new ZodValidationPipe(z.string().uuid());
const pageSchema = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(25), q: z.string().trim().max(120).optional() });
const refundAmountPattern = /^[1-9]\d{0,18}$/;
const refundIdempotencyPattern = /^[A-Za-z0-9_-]{16,128}$/;
const refundSchema = z.object({ paymentTransactionId: z.string().uuid().optional(), orderId: z.string().uuid().optional(), amountMinor: z.string().regex(refundAmountPattern), reason: z.string().trim().min(3).max(500), idempotencyKey: z.string().regex(refundIdempotencyPattern) }).strict().refine((value) => Boolean(value.paymentTransactionId) !== Boolean(value.orderId), { message: 'Provide exactly one paymentTransactionId or orderId' });
const reconciliationSchema = z.object({ scope: z.enum(['wallet', 'ledger', 'payment']) }).strict();
const walletStatusSchema = z.object({ status: z.enum(['active', 'frozen']), reason: z.string().trim().min(3).max(500) }).strict();
const reversalSchema = z.object({ reason: z.string().trim().min(3).max(500), idempotencyKey: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/) }).strict();
const refundDecisionSchema = z.object({ decision: z.enum(['approved', 'rejected']), reason: z.string().trim().min(3).max(500) }).strict();
const financePermissions = ['finance.wallets.read', 'finance.wallets.manage', 'finance.ledger.read', 'finance.ledger.reverse', 'finance.payments.read', 'finance.refunds.read', 'finance.refunds.manage', 'finance.refunds.approve', 'finance.reconciliation.read', 'finance.reconciliation.manage'] as const;

const refundBodyProperties = {
  amountMinor: { type: 'string', pattern: refundAmountPattern.source, description: 'Positive minor-unit amount. The service caps it at 9223372036854775807 and at the remaining refundable amount.' },
  reason: { type: 'string', minLength: 3, maxLength: 500, description: 'Length after trimming whitespace. The service also validates the redacted reason.' },
  idempotencyKey: { type: 'string', pattern: refundIdempotencyPattern.source },
};
const refundRequired = ['amountMinor', 'reason', 'idempotencyKey'];

@ApiTags('Finance')
@Controller({ path: 'finance', version: '1' })
@UseGuards(SessionAuthGuard)
export class FinanceController {
  constructor(private readonly finance: FinanceService, private readonly ledger: LedgerService, private readonly walletOperations: WalletOperationsService, private readonly authorization: AuthorizationService) {}

  @Post('admin/permissions/bootstrap')
  @UseGuards(PermissionGuard)
  @RequirePermissions('access.roles.permissions.manage')
  async bootstrapFinancePermissions(@Req() request: FinanceRequest) {
    if (!(await this.authorization.isOwner(request.user.id))) throw new ForbiddenException('Only the protected owner can provision Finance permission definitions');
    return this.finance.provisionPermissionDefinitions(request.user.id, financePermissions);
  }

  @Get('wallets/me')
  @ApiOperation({ summary: 'List the authenticated customer wallets' })
  wallets(@Req() request: FinanceRequest) { return this.finance.walletsForUser(request.user.id); }

  @Get('wallets/me/:walletId/entries')
  @ApiOperation({ summary: 'List ledger history for an owned wallet' })
  async walletEntries(@Req() request: FinanceRequest, @Param('walletId', entityIdPipe) walletId: string, @Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) {
    const result = await this.finance.walletHistory(request.user.id, walletId, query);
    if (!result) throw new NotFoundException();
    return result;
  }

  @Get('payment-methods')
  @ApiOperation({ summary: 'List available payment methods' })
  paymentMethods() { return this.finance.paymentMethods(); }

  @Get('payment-readiness')
  @ApiOperation({ summary: 'Report payment provider readiness without creating a payment' })
  paymentReadiness() { return this.finance.paymentReadiness(); }

  @Get('wallet-funding-readiness')
  @ApiOperation({ summary: 'Report wallet funding readiness without creating a payment' })
  walletFundingReadiness() { return this.finance.walletFundingReadiness(); }

  @Get('wallet-reservation-readiness')
  @ApiOperation({ summary: 'Report reservation and release readiness' })
  walletReservationReadiness() { return this.finance.walletReservationReadiness(); }

  @Get('payments/me')
  @ApiOperation({ summary: 'List the authenticated customer payment history' })
  payments(@Req() request: FinanceRequest, @Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.finance.paymentsForUser(request.user.id, query); }

  @Get('payments/me/:paymentId')
  @ApiOperation({ summary: 'Read one payment owned by the authenticated customer' })
  async payment(@Req() request: FinanceRequest, @Param('paymentId', entityIdPipe) paymentId: string) {
    const result = await this.finance.paymentForUser(request.user.id, paymentId);
    if (!result) throw new NotFoundException();
    return result;
  }

  @Get('refunds/me')
  @ApiOperation({ summary: 'List the authenticated customer refund history' })
  refunds(@Req() request: FinanceRequest, @Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.finance.refundsForUser(request.user.id, query); }

  @Get('refunds/me/:refundId')
  @ApiOperation({ summary: 'Read one refund owned by the authenticated customer' })
  async refund(@Req() request: FinanceRequest, @Param('refundId', entityIdPipe) refundId: string) {
    const result = await this.finance.refundForUser(request.user.id, refundId);
    if (!result) throw new NotFoundException();
    return result;
  }

  @Post('refunds')
  @ApiOperation({ summary: 'Request a refund for a verified settled payment or a wallet-paid order' })
  @ApiBody({ required: true, schema: { oneOf: [
    { type: 'object', additionalProperties: false, required: ['paymentTransactionId', ...refundRequired], properties: {
      paymentTransactionId: { type: 'string', format: 'uuid' }, ...refundBodyProperties,
    } },
    { type: 'object', additionalProperties: false, required: ['orderId', ...refundRequired], properties: {
      orderId: { type: 'string', format: 'uuid' }, ...refundBodyProperties,
    } },
  ] } })
  requestRefund(@Req() request: FinanceRequest, @Body(new ZodValidationPipe(refundSchema)) body: z.infer<typeof refundSchema>) {
    if (body.orderId) return this.walletOperations.requestWalletOrderRefund(request.user.id, { orderId: body.orderId, amountMinor: body.amountMinor, reason: body.reason, idempotencyKey: body.idempotencyKey });
    return this.finance.requestRefund(request.user.id, { paymentTransactionId: body.paymentTransactionId!, amountMinor: body.amountMinor, reason: body.reason, idempotencyKey: body.idempotencyKey });
  }

  @Get('admin/wallets')
  @UseGuards(PermissionGuard)
  @RequirePermissions('finance.wallets.read')
  adminWallets(@Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.finance.adminWallets(query); }

  @Get('admin/wallets/:walletId')
  @UseGuards(PermissionGuard)
  @RequirePermissions('finance.wallets.read')
  async adminWallet(@Param('walletId', entityIdPipe) walletId: string) {
    const result = await this.finance.adminWallet(walletId);
    if (!result) throw new NotFoundException();
    return result;
  }

  @Post('admin/wallets/:walletId/status')
  @UseGuards(PermissionGuard)
  @RequirePermissions('finance.wallets.manage')
  async setWalletStatus(@Req() request: FinanceRequest, @Param('walletId', entityIdPipe) walletId: string, @Body(new ZodValidationPipe(walletStatusSchema)) body: z.infer<typeof walletStatusSchema>) {
    if (!(await this.finance.hasMfaSession(request.user.id, request.user.sessionId))) throw new ForbiddenException('MFA reauthentication is required');
    return this.finance.setWalletStatus(request.user.id, walletId, body.status, body.reason);
  }

  @Get('admin/payments')
  @UseGuards(PermissionGuard)
  @RequirePermissions('finance.payments.read')
  adminPayments(@Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.finance.adminPayments(query); }

  @Get('admin/ledger')
  @UseGuards(PermissionGuard)
  @RequirePermissions('finance.ledger.read')
  adminLedger(@Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.finance.adminLedger(query); }

  @Post('admin/ledger/:transactionId/reversal')
  @UseGuards(PermissionGuard)
  @RequirePermissions('finance.ledger.reverse')
  async reverseLedger(@Req() request: FinanceRequest, @Param('transactionId', entityIdPipe) transactionId: string, @Body(new ZodValidationPipe(reversalSchema)) body: z.infer<typeof reversalSchema>) {
    if (!(await this.finance.hasMfaSession(request.user.id, request.user.sessionId))) throw new ForbiddenException('MFA reauthentication is required');
    return this.ledger.reverse(request.user.id, transactionId, body.idempotencyKey, body.reason);
  }

  @Get('admin/refunds')
  @UseGuards(PermissionGuard)
  @RequirePermissions('finance.refunds.read')
  adminRefunds(@Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.finance.adminRefunds(query); }

  @Post('admin/refunds/:refundId/decision')
  @UseGuards(PermissionGuard)
  @RequirePermissions('finance.refunds.approve')
  async decideRefund(@Req() request: FinanceRequest, @Param('refundId', entityIdPipe) refundId: string, @Body(new ZodValidationPipe(refundDecisionSchema)) body: z.infer<typeof refundDecisionSchema>) {
    if (!(await this.finance.hasMfaSession(request.user.id, request.user.sessionId))) throw new ForbiddenException('MFA reauthentication is required');
    return this.finance.decideRefund(request.user.id, refundId, body.decision, body.reason);
  }

  @Post('admin/refunds/:refundId/process-wallet')
  @UseGuards(PermissionGuard)
  @RequirePermissions('finance.refunds.manage')
  async processWalletRefund(@Req() request: FinanceRequest, @Param('refundId', entityIdPipe) refundId: string) {
    if (!(await this.finance.hasMfaSession(request.user.id, request.user.sessionId))) throw new ForbiddenException('MFA reauthentication is required');
    return this.walletOperations.processApprovedWalletRefund(refundId, request.user.id);
  }

  @Get('admin/reconciliation-runs')
  @UseGuards(PermissionGuard)
  @RequirePermissions('finance.reconciliation.read')
  adminReconciliation(@Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.finance.reconciliationRuns(query); }

  @Get('admin/reconciliation-runs/:runId/items')
  @UseGuards(PermissionGuard)
  @RequirePermissions('finance.reconciliation.read')
  reconciliationItems(@Param('runId', entityIdPipe) runId: string, @Query(new ZodValidationPipe(pageSchema)) query: z.infer<typeof pageSchema>) { return this.finance.reconciliationItems(runId, query); }

  @Post('admin/reconciliation-runs')
  @UseGuards(PermissionGuard)
  @RequirePermissions('finance.reconciliation.manage')
  async runReconciliation(@Req() request: FinanceRequest, @Body(new ZodValidationPipe(reconciliationSchema)) body: z.infer<typeof reconciliationSchema>) {
    if (!(await this.finance.hasMfaSession(request.user.id, request.user.sessionId))) throw new ForbiddenException('MFA reauthentication is required');
    return this.finance.runInternalReconciliation(request.user.id, body.scope);
  }
}
