/* global process, console */
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../dist/app.module.js';
import { PrismaService } from '../dist/infrastructure/database/prisma.service.js';

if (process.env.SOCIALONE_PROVIDER_REGISTRY_APPROVED !== 'true') throw new Error('Provider registry apply requires the owner-approved local execution flag');

const definitions = [
  { code: 'rexzy', name: 'Rexzy', adapter_key: 'rexzy-read-only', account_code: 'development-read-only', version_key: 'v1', base_host: 'https://rexzy.app/api/v1', documentation_url: 'https://rexzy.app/manage/api/docs', secret_ref: 'env:REXZY_API_KEY' },
  { code: 'ads4u', name: 'ADS4U', adapter_key: 'ads4u-read-only', account_code: 'development-read-only', version_key: 'v2', base_host: 'https://ads4u.co/api/v2', documentation_url: 'https://ads4u.co/api', secret_ref: 'env:ADS4U_API_KEY' },
  { code: 'byshop', name: 'BYShop', adapter_key: 'byshop-read-only', account_code: 'development-read-only', version_key: 'v1', base_host: 'https://byshop.me/api', documentation_url: 'https://byshop.me/buy/?page=api_byshop', secret_ref: 'env:BYSHOP_APIKEY', capabilities: [
    ['balance.read', 'supported'], ['catalog.read', 'supported'], ['history.read', 'supported'],
    ['purchase', 'unsupported'], ['report', 'unsupported'], ['license.activate', 'unsupported'],
  ] },
];

const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
try {
  const prisma = app.get(PrismaService);
  const result = await prisma.$transaction(async (tx) => {
    for (const definition of definitions) {
      const provider = await tx.integrationProviders.upsert({
        where: { code: definition.code },
        create: { code: definition.code, name: definition.name, adapter_key: definition.adapter_key, status: 'read_only', trust_level: 'unverified' },
        update: { name: definition.name, adapter_key: definition.adapter_key, status: 'read_only', trust_level: 'unverified' },
      });
      const account = await tx.integrationProviderAccounts.upsert({
        where: { provider_id_environment_account_code: { provider_id: provider.id, environment: 'production', account_code: definition.account_code } },
        create: { provider_id: provider.id, environment: 'production', account_code: definition.account_code, read_enabled: true, live_order_enabled: false, status: 'active' },
        update: { read_enabled: true, live_order_enabled: false, status: 'active' },
      });
      const version = await tx.integrationProviderApiVersions.upsert({
        where: { provider_id_version_key: { provider_id: provider.id, version_key: definition.version_key } },
        create: { provider_id: provider.id, version_key: definition.version_key, base_host: definition.base_host, contract_status: 'read_verified', verified_at: new Date(), documentation_url: definition.documentation_url },
        update: { base_host: definition.base_host, contract_status: 'read_verified', verified_at: new Date(), documentation_url: definition.documentation_url },
      });
      await tx.integrationProviderCredentials.upsert({
        where: { provider_account_id_secret_ref: { provider_account_id: account.id, secret_ref: definition.secret_ref } },
        create: { provider_account_id: account.id, secret_ref: definition.secret_ref, status: 'active' },
        update: { status: 'active' },
      });
      for (const [operation, support_state] of definition.capabilities ?? []) {
        await tx.integrationProviderCapabilities.upsert({
          where: { provider_account_id_api_version_id_operation: { provider_account_id: account.id, api_version_id: version.id, operation } },
          create: { provider_account_id: account.id, api_version_id: version.id, operation, support_state, evidence_ref: 'owner-approved-contract:docs/integrations/PROVIDER_INTEGRATION.md', verified_at: new Date() },
          update: { support_state, evidence_ref: 'owner-approved-contract:docs/integrations/PROVIDER_INTEGRATION.md', verified_at: new Date() },
        });
      }
      if (!version.id) throw new Error('Provider API version provisioning failed');
    }
    const legacy = await tx.integrationProviders.updateMany({ where: { code: { in: ['24term', '24social'] } }, data: { status: 'disabled' } });
    return { provider_count: definitions.length, development_read_only_accounts: definitions.length, api_versions: definitions.length, credential_references: definitions.length, legacy_rows_set_disabled: legacy.count, live_orders_enabled: false };
  }, { isolationLevel: 'Serializable', maxWait: 5000, timeout: 20000 });
  console.log(JSON.stringify({ status: 'applied_idempotently', ...result }));
} finally {
  await app.close();
}
