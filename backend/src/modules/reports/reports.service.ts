import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';

export const REPORT_SCOPES = ['sales', 'orders', 'products', 'customers', 'payments', 'wallets', 'refunds', 'promotions', 'affiliates', 'support', 'audit'] as const;
export type ReportScope = typeof REPORT_SCOPES[number];
type Query = { from: string; to: string; page?: number; pageSize?: number; status?: string; q?: string; sort?: 'asc' | 'desc' };

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  private dates(query: Query) {
    const from = new Date(query.from); const to = new Date(query.to);
    if (!Number.isFinite(from.getTime()) || !Number.isFinite(to.getTime()) || from >= to || to.getTime() - from.getTime() > 366 * 86400000) throw new BadRequestException('Choose a valid date range of at most 366 days');
    return { from, to, page: query.page ?? 1, pageSize: query.pageSize ?? 25 };
  }

  async report(scope: ReportScope, query: Query) {
    const { from, to, page, pageSize } = this.dates(query); const skip = (page - 1) * pageSize;
    const range = { gte: from, lt: to };
    switch (scope) {
      case 'sales': {
        const rows = await this.prisma.$queryRaw<Array<{ day: Date; currency_code: string; orders: bigint; gross_minor: bigint }>>`SELECT date_trunc('day', created_at)::date AS day, currency_code, COUNT(*)::bigint AS orders, COALESCE(SUM(total_minor),0)::bigint AS gross_minor FROM commerce.orders WHERE status IN ('completed','partially_refunded','refunded') AND created_at >= ${from} AND created_at < ${to} GROUP BY 1, 2 ORDER BY 1 ${query.sort === 'asc' ? Prisma.sql`ASC` : Prisma.sql`DESC`}, 2 LIMIT ${pageSize} OFFSET ${skip}`;
        return { data: rows.map((row) => ({ day: row.day.toISOString().slice(0, 10), currency_code: row.currency_code, orders: row.orders.toString(), gross_minor: row.gross_minor.toString() })), page, pageSize };
      }
      case 'orders': {
        const where = { created_at: range, ...(query.status ? { status: query.status } : {}), ...(query.q ? { order_number: { contains: query.q, mode: 'insensitive' as const } } : {}) };
        const [data, total] = await Promise.all([this.prisma.commerceOrders.findMany({ where, skip, take: pageSize, orderBy: { created_at: query.sort ?? 'desc' }, select: { id: true, order_number: true, status: true, currency_code: true, subtotal_minor: true, discount_minor: true, total_minor: true, created_at: true } }), this.prisma.commerceOrders.count({ where })]);
        return { data: data.map((row) => ({ ...row, subtotal_minor: row.subtotal_minor.toString(), discount_minor: row.discount_minor.toString(), total_minor: row.total_minor.toString() })), total, page, pageSize };
      }
      case 'products': {
        const where = { created_at: range, ...(query.status ? { status: query.status } : {}), ...(query.q ? { OR: [{ name: { contains: query.q, mode: 'insensitive' as const } }, { canonical_id: { contains: query.q, mode: 'insensitive' as const } }] } : {}) };
        const [data, total] = await Promise.all([this.prisma.catalogProducts.findMany({ where, skip, take: pageSize, orderBy: { created_at: query.sort ?? 'desc' }, select: { id: true, canonical_id: true, name: true, product_type: true, status: true, market_id: true, created_at: true } }), this.prisma.catalogProducts.count({ where })]); return { data, total, page, pageSize };
      }
      case 'customers': {
        const [total, active, verified] = await Promise.all([this.prisma.identityUsers.count({ where: { created_at: range } }), this.prisma.identityUsers.count({ where: { created_at: range, status: 'active' } }), this.prisma.identityUsers.count({ where: { created_at: range, email_verified_at: { not: null } } })]);
        return { data: [{ registered: total, active, email_verified: verified }], total: 1, page, pageSize };
      }
      case 'payments': {
        const where = { created_at: range, ...(query.status ? { status: query.status } : {}) };
        const [data, total] = await Promise.all([this.prisma.financePaymentTransactions.findMany({ where, skip, take: pageSize, orderBy: { created_at: query.sort ?? 'desc' }, select: { id: true, status: true, amount_minor: true, currency_code: true, verified_at: true, created_at: true } }), this.prisma.financePaymentTransactions.count({ where })]);
        return { data: data.map((row) => ({ ...row, amount_minor: row.amount_minor.toString() })), total, page, pageSize };
      }
      case 'wallets': {
        const [count, balance, available] = await Promise.all([this.prisma.financeWallets.count(), this.prisma.financeWallets.aggregate({ _sum: { balance_minor: true } }), this.prisma.financeWallets.aggregate({ _sum: { available_minor: true } })]);
        return { data: [{ wallet_count: count, balance_minor: (balance._sum.balance_minor ?? 0n).toString(), available_minor: (available._sum.available_minor ?? 0n).toString() }], total: 1, page, pageSize };
      }
      case 'refunds': {
        const where = { created_at: range, ...(query.status ? { status: query.status } : {}) };
        const [data, total] = await Promise.all([this.prisma.financeRefunds.findMany({ where, skip, take: pageSize, orderBy: { created_at: query.sort ?? 'desc' }, select: { id: true, order_id: true, status: true, amount_minor: true, currency_code: true, created_at: true, completed_at: true } }), this.prisma.financeRefunds.count({ where })]);
        return { data: data.map((row) => ({ ...row, amount_minor: row.amount_minor.toString() })), total, page, pageSize };
      }
      case 'promotions': {
        const rows = await this.prisma.contentPromotionRedemptions.groupBy({ by: ['promotion_id', 'currency_code'], where: { redeemed_at: range }, _count: { promotion_id: true }, _sum: { discount_minor: true }, skip, take: pageSize, orderBy: { promotion_id: query.sort ?? 'desc' } });
        return { data: rows.map((row) => ({ promotion_id: row.promotion_id, currency_code: row.currency_code, redemptions: row._count.promotion_id, discount_minor: (row._sum.discount_minor ?? 0n).toString() })), page, pageSize };
      }
      case 'affiliates': {
        const where = { verified_at: { gte: from, lt: to } };
        const [clicks, conversions, total] = await Promise.all([this.prisma.marketplaceAffiliateClicks.count({ where: { occurred_at: range } }), this.prisma.marketplaceAffiliateConversions.findMany({ where, skip, take: pageSize, orderBy: { verified_at: query.sort ?? 'desc' }, select: { id: true, offer_id: true, status: true, commission_minor: true, currency_code: true, verified_at: true } }), this.prisma.marketplaceAffiliateConversions.count({ where })]);
        return { data: conversions.map((row) => ({ ...row, commission_minor: row.commission_minor.toString() })), total, clicks, page, pageSize };
      }
      case 'support': {
        const where = { created_at: range, ...(query.status ? { status: query.status } : {}) };
        const [data, total] = await Promise.all([this.prisma.supportTickets.findMany({ where, skip, take: pageSize, orderBy: { created_at: query.sort ?? 'desc' }, select: { id: true, status: true, priority: true, created_at: true, closed_at: true } }), this.prisma.supportTickets.count({ where })]); return { data, total, page, pageSize };
      }
      case 'audit': {
        const action = query.q?.trim().replace(/[\\%_]/gu, '\\$&');
        const where: Prisma.AuditEventsWhereInput = {
          created_at: range,
          ...(query.status ? { outcome: query.status } : {}),
          ...(action ? { action: { contains: action, mode: 'insensitive' } } : {}),
        };
        const [data, total] = await Promise.all([
          this.prisma.auditEvents.findMany({
            where, skip, take: pageSize,
            orderBy: [{ created_at: query.sort ?? 'desc' }, { id: 'asc' }],
            select: { id: true, actor_type: true, action: true, entity_schema: true, entity_type: true, outcome: true, created_at: true },
          }),
          this.prisma.auditEvents.count({ where }),
        ]);
        return { data, total, page, pageSize };
      }
    }
  }

  async exportCsv(actorId: string, scope: ReportScope, query: Query) {
    const result = await this.report(scope, { ...query, page: 1, pageSize: Math.min(query.pageSize ?? 100, 1000) });
    const rows = 'data' in result && Array.isArray(result.data) ? result.data as Array<Record<string, unknown>> : [];
    const headers = [...new Set(rows.flatMap((row) => Object.keys(row)))];
    const csv = [headers.join(','), ...rows.map((row) => headers.map((header) => this.csvCell(row[header])).join(','))].join('\r\n');
    await this.prisma.auditExportEvents.create({ data: { actor_user_id: actorId, scope, reason: `report_export:${scope};from=${query.from};to=${query.to}`, row_count: BigInt(rows.length), outcome: 'completed' } });
    return csv;
  }

  private csvCell(value: unknown) {
    let text = value instanceof Date ? value.toISOString() : value === null || value === undefined ? '' : String(value);
    const negativeNumber = /^-\d+(?:\.\d+)?$/u.test(text);
    if (/^[\t\r\n]/u.test(text) || (!negativeNumber && /^\s*[=+@＝＋－＠-]/u.test(text))) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  }
}
