import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
const workspace = readFileSync(resolve(root, 'pnpm-workspace.yaml'), 'utf8');
const inventory = JSON.parse(readFileSync(resolve(root, 'references/requirements/screen-inventory-v49.json'), 'utf8'));
const required = [
  'pnpm-lock.yaml', 'frontend/nuxt.config.ts', 'frontend/app/app.vue',
  'frontend/app/pages/index.vue', 'frontend/app/adapters/http/.gitkeep',
  'frontend/app/adapters/mock/.gitkeep', 'backend/src/main.ts',
  'backend/src/health/health.controller.ts', 'backend/prisma/schema.prisma',
  'packages/contracts/package.json', 'packages/api-client/package.json',
  'packages/shared/package.json', 'packages/config/package.json',
  'docs/architecture/TARGET_ARCHITECTURE.md', 'docs/architecture/APPLICATION_ARCHITECTURE.md',
  'docs/database/DATABASE_DESIGN.md', 'docs/database/DATABASE_PHYSICAL_DESIGN.md',
  'references/requirements/SCREEN_INVENTORY_V49.md',
  'references/requirements/ACTION_INVENTORY_V49.md',
];
const forbidden = [
  'backend/app', 'backend/migrations', 'frontend/legacy', 'frontend/src',
  'frontend/.nuxt', 'frontend/.output', 'web', 'server.py', '.env',
];
const missing = required.filter((path) => !existsSync(resolve(root, path)));
const stale = forbidden.filter((path) => existsSync(resolve(root, path)));
const screens = Array.isArray(inventory.screens) ? inventory.screens.length : -1;
if (pkg.packageManager !== 'pnpm@11.25.0' || !workspace.includes('packages/*') || missing.length || stale.length || screens !== 110) {
  console.error(JSON.stringify({ packageManager: pkg.packageManager, missing, stale, screens }, null, 2));
  process.exit(1);
}
console.log('Workspace foundation verified; 110 V49 screen requirements preserved.');
