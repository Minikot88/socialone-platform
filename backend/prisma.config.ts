import dotenv from 'dotenv';
import { defineConfig } from 'prisma/config';

dotenv.config({ path: process.env.SOCIALONE_MIGRATION_ENV_FILE ?? '.env.migrate' });

const directUrl = process.env.DIRECT_URL;
if (!directUrl) {
  throw new Error('DIRECT_URL is required for Prisma CLI commands; migration credentials must be provided separately');
}

let migrationUrl: URL;
try {
  migrationUrl = new URL(directUrl);
} catch {
  throw new Error('DIRECT_URL must be a valid PostgreSQL URL; connection details redacted');
}

if (!['postgres:', 'postgresql:'].includes(migrationUrl.protocol)) {
  throw new Error('DIRECT_URL must use the standard PostgreSQL URL scheme');
}
const migrationUser = decodeURIComponent(migrationUrl.username);
const developmentMasteradminException = migrationUser === 'masteradmin' && process.env.NODE_ENV === 'development';
if (migrationUser !== 'socialone_migrator' && !developmentMasteradminException) {
  throw new Error('DIRECT_URL must use socialone_migrator; masteradmin is allowed only for explicit development mode');
}
if (migrationUrl.searchParams.get('schema') !== 'system') {
  throw new Error('DIRECT_URL must set schema=system for Prisma migration metadata');
}
const localHosts = new Set(['127.0.0.1', 'localhost', '::1', 'postgres']);
if (!localHosts.has(migrationUrl.hostname)) {
  if (migrationUrl.searchParams.get('sslmode') !== 'verify-full' || !migrationUrl.searchParams.get('sslrootcert')) {
    throw new Error('Remote DIRECT_URL requires sslmode=verify-full and a CA certificate path');
  }
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: directUrl },
});
