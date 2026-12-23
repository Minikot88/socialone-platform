import 'dotenv/config';
import { defineConfig } from 'prisma/config';

const localMigrationUrl = 'postgresql://socialone_migrate:local-dev-only@127.0.0.1:5432/socialone_dev';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: process.env.DIRECT_URL ?? localMigrationUrl },
});
