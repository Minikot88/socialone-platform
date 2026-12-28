import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const root = process.cwd();
const read = (p) => readFileSync(resolve(root, p), 'utf8');
const json = (p) => JSON.parse(read(p));
const pkg = json('package.json');
const backend = json('backend/package.json');
const frontend = json('frontend/package.json');
const workspace = read('pnpm-workspace.yaml');
const lock = read('pnpm-lock.yaml');
const nuxt = read('frontend/nuxt.config.ts');
const prisma = read('backend/prisma/schema.prisma');
const moduleNotes = read('backend/src/modules/README.md');
const boundaryHeading = 'The remaining business module boundaries are reserved below; their business logic remains out of scope until separately approved.';
const boundaryList = moduleNotes.split(boundaryHeading)[1] ?? '';
const domains = Array.from(boundaryList.matchAll(/`([^`]+)`/g), (m) => m[1]);
const inventory = json('references/requirements/screen-inventory-v49.json');
const required = [
  'pnpm-lock.yaml','frontend/tsconfig.json','frontend/nuxt.config.ts','frontend/i18n/locales/en.json',
  'frontend/app/app.vue','frontend/app/pages/index.vue','frontend/app/features/README.md','frontend/app/adapters/README.md',
  'backend/tsconfig.json','backend/tsconfig.build.json','backend/src/main.ts','backend/src/worker.ts',
  'backend/src/modules/README.md','backend/src/infrastructure/README.md','backend/src/workers/README.md','backend/prisma/schema.prisma',
  'packages/contracts/package.json','packages/api-client/package.json','packages/shared/package.json','packages/config/package.json',
  'docs/architecture/TARGET_ARCHITECTURE.md','docs/architecture/APPLICATION_ARCHITECTURE.md',
  'docs/database/DATABASE_DESIGN.md','docs/database/DATABASE_PHYSICAL_DESIGN.md',
  'references/requirements/SCREEN_INVENTORY_V49.md','references/requirements/ACTION_INVENTORY_V49.md'
];
const forbidden = ['backend/migrations','frontend/legacy','frontend/src','web','server.py'];
const missing = required.filter((p) => !existsSync(resolve(root,p)));
const stale = forbidden.filter((p) => existsSync(resolve(root,p)));
const trackedSensitivePaths = execFileSync('git', ['ls-files', '--', '.env', 'backend/.env', 'backend/.env.migrate', 'apikey-24term.md', 'aptkey-24Social.md'], { encoding: 'utf8' }).split(/\r?\n/).filter(Boolean);
const builds = ["'@prisma/client': true","'@prisma/engines': true",'esbuild: true','prisma: true','vue-demi: true',"'@scarf/scarf': false"];
const buildPolicy = workspace.includes('strictDepBuilds: true') && builds.every((x) => workspace.includes(x));
const lockImporters = ['  backend:','  frontend:','  packages/api-client:','  packages/config:','  packages/contracts:','  packages/shared:'].every((x) => lock.includes(x));
const architecture = Boolean(backend.dependencies['@nestjs/platform-fastify'] && backend.dependencies['@prisma/client'] && frontend.dependencies.nuxt && frontend.dependencies.vue);
const runtimes = backend.scripts['start:api'] && backend.scripts['start:worker'] && read('backend/src/worker.ts').includes('createApplicationContext') && !read('backend/src/worker.ts').includes('listen(');
const loopback = nuxt.includes("host: '127.0.0.1'");
const dbAuthority = prisma.includes('provider = \"postgresql\"') && !existsSync(resolve(root,'database/migrations'));
const screens = Array.isArray(inventory.screens) ? inventory.screens.length : -1;
const errors = { packageManager: pkg.packageManager, buildPolicy, lockImporters, architecture, runtimes, loopback, dbAuthority, domainCount: domains.length, missing, stale, trackedSensitivePaths, screens };
if (pkg.packageManager !== 'pnpm@11.25.0' || !buildPolicy || !lockImporters || !architecture || !runtimes || !loopback || !dbAuthority || domains.length !== 29 || missing.length || stale.length || trackedSensitivePaths.length || screens !== 110) { console.error(JSON.stringify(errors,null,2)); process.exit(1); }
console.log('Foundation config and boundaries verified; 29 domains and 110 V49 screen requirements preserved.');
