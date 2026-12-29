import { createRequire } from 'node:module';
import { PrismaService } from '../src/infrastructure/database/prisma.service.js';
import { environmentSchema } from '../src/config/environment.schema.js';
import { normalizeAds4uService, normalizeRexzyInputRequirements, normalizeProviderCategory } from '../src/modules/integration/provider-category-normalization.js';
const require = createRequire(new URL('../package.json', import.meta.url));
require('dotenv').config({ quiet: true });
const env = environmentSchema.parse(process.env), target = new URL(env.DATABASE_URL);
if (env.NODE_ENV !== 'development' || env.DATABASE_SSL_MODE !== 'verify-full' || target.pathname !== '/socialone_db' || !target.hostname.endsWith('.aivencloud.com')) throw Error('Unapproved target');
globalThis.fetch = async () => { throw Error('HTTP denied'); };
const obj = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};
const dec = (v: unknown) => { const s = String(v ?? ''); if (!/^\d+(?:\.\d+)?$/u.test(s)) return null;
  const [a,b=''] = s.split('.'); const f=b.replace(/0+$/u,''); return a.replace(/^0+(?=\d)/u,'')+(f?'.'+f:''); };
const db = new PrismaService();
const result: Record<string, unknown> = {};
try {
  await db.$transaction(async tx => {
    await tx.$executeRaw`SET TRANSACTION READ ONLY`;
    const [guard] = await tx.$queryRaw<Array<{ok:boolean}>>`SELECT current_database() = 'socialone_db' AND current_setting('transaction_read_only') = 'on' AS ok`;
    if (!guard?.ok) throw Error('Read-only guard failed');
    for (const code of ['rexzy','ads4u'] as const) {
      const account = await tx.integrationProviderAccounts.findFirst({ where: { relatedProviderId: { code } }, select: { id: true,
        fromIntegrationProviderSyncRunsProviderAccountId: { where: { sync_type: 'catalog', status: 'succeeded', complete_snapshot: true }, orderBy: { finished_at: 'desc' }, take: 1, select: { id: true } } } });
      const run = account?.fromIntegrationProviderSyncRunsProviderAccountId[0];
      if (!account || !run) throw Error('Complete snapshot missing');
      const c = { products: 0, historicalProducts: 0, categorySuggestions: 0, sourcePackages: 0, missingPackageRows: 0,
        duplicateAmounts: 0, historicalPackageRows: 0, currentPackageRows: 0, mapped: 0, unmapped: 0,
        costMatches: 0, costMismatches: 0, missingCost: 0, unknownCost: 0, currencyMatches: 0, currencyMismatches: 0,
        unknownCurrency: 0, noCostExpiry: 0, expiredCost: 0, inputVerified: 0, inputPartial: 0, inputNoExtra: 0,
        serviceRates: 0, serviceBoundsValid: 0, serviceRateCurrencyUnknown: 0, serviceRateUnitUnknown: 0,
        activeMappings: 0, verifiedMappings: 0 };
      const systems: Record<string, { products: number; packages: number; mapped: number; unmapped: number; wrongType: number; missingCost: number }> = {};
      let cursor: string | undefined;
      for (;;) {
        const rows = await tx.integrationProviderProducts.findMany({ where: { provider_account_id: account.id, ...(cursor ? { id: { gt: cursor } } : {}) }, orderBy: { id: 'asc' }, take: 300,
          select: { id: true, external_product_id: true, last_seen_run_id: true, source_payload_redacted: true,
            fromIntegrationProviderVariantsProviderProductId: { select: { external_variant_id: true, input_contract: true,
              fromIntegrationProviderPricesProviderVariantId: { orderBy: { observed_at: 'desc' }, take: 1, select: { cost_numeric: true, currency_code: true, fresh_until: true } },
              fromIntegrationProviderMappingsProviderVariantId: { select: {
                active: true, verification_state: true, relatedInternalVariantId: { select: { relatedProductId: { select: { product_type: true } } } },
              } },
            } },
          },
        });
        if (!rows.length) break;
        cursor = rows.at(-1)!.id;
        for (const row of rows) {
          if (row.last_seen_run_id !== run.id) { c.historicalProducts++; continue; }
          c.products++; const payload = obj(row.source_payload_redacted);
          const system = code === 'rexzy' && ['game-topup','mobile-topup','cash-card'].includes(String(payload.system)) ? String(payload.system) : code === 'ads4u' ? 'social' : 'unknown';
          const group = systems[system] ??= { products: 0, packages: 0, mapped: 0, unmapped: 0, wrongType: 0, missingCost: 0 };
          group.products++;
          if (normalizeProviderCategory(code, row.external_product_id, payload)) c.categorySuggestions++;
          if (code === 'ads4u') {
            const service = normalizeAds4uService(row.external_product_id, payload);
            if (service?.rate != null) c.serviceRates++;
            if (service?.quantity_bounds_valid) c.serviceBoundsValid++;
            if (service?.rate != null && service.rate_currency === null) c.serviceRateCurrencyUnknown++;
            if (service?.rate != null && service.rate_unit === null) c.serviceRateUnitUnknown++;
            continue;
          }
          const packages = new Map<string,Record<string,unknown>>();
          for (const item of Array.isArray(payload.packages) ? payload.packages : []) {
            c.sourcePackages++; const p = obj(item), amount = dec(p.amount);
            if (amount === null) continue;
            if (packages.has(amount)) c.duplicateAmounts++; packages.set(amount,p);
          }
          const actual = new Set(row.fromIntegrationProviderVariantsProviderProductId.map(v => v.external_variant_id));
          for (const amount of packages.keys()) if (!actual.has(amount)) c.missingPackageRows++;
          for (const v of row.fromIntegrationProviderVariantsProviderProductId) {
            const p = packages.get(v.external_variant_id);
            if (!p) { c.historicalPackageRows++; continue; }
            c.currentPackageRows++;
            group.packages++;
            const links = v.fromIntegrationProviderMappingsProviderVariantId;
            if (links.length) c.mapped++; else c.unmapped++;
            if (links.length) group.mapped++; else group.unmapped++;
            const expectedType = ({ 'game-topup': 'game', 'mobile-topup': 'mobile', 'cash-card': 'prepaid' } as Record<string,string>)[system];
            if (expectedType && links.some(l => l.relatedInternalVariantId.relatedProductId.product_type !== expectedType)) group.wrongType++;
            for (const l of links) { if (l.active) c.activeMappings++; if (l.verification_state === 'verified') c.verifiedMappings++; }
            const state = normalizeRexzyInputRequirements(v.input_contract)?.state;
            if (state === 'verified') c.inputVerified++; else if (state === 'partial') c.inputPartial++; else if (state === 'verified_no_extra_fields') c.inputNoExtra++;
            const cost = dec(p.provider_cost), price = v.fromIntegrationProviderPricesProviderVariantId[0];
            if (cost === null) c.unknownCost++; else if (!price) { c.missingCost++; group.missingCost++; } else {
              if (cost === dec(price.cost_numeric.toFixed())) c.costMatches++; else c.costMismatches++;
              const currency = typeof payload.currency === 'string' ? payload.currency : null;
              if (!currency) c.unknownCurrency++; else if (currency === price.currency_code) c.currencyMatches++; else c.currencyMismatches++;
              if (!price.fresh_until) c.noCostExpiry++; else if (price.fresh_until <= new Date()) c.expiredCost++;
            }
          }
        }
        if (rows.length < 300) break;
      }
      result[code] = { ...c, systems };
    }
  }, { isolationLevel: 'RepeatableRead', maxWait: 10000, timeout: 90000 });
  console.log(JSON.stringify({ readOnly: true, observedAt: new Date().toISOString(), result }));
} catch (error) { console.error('Read-only reconciliation failed:', (error as {code?:string;name?:string}).code ?? (error as Error).name); process.exitCode = 1; }
finally { await db.$disconnect(); }
