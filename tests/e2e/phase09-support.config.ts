import { defineConfig } from '@playwright/test';

const origin = 'http://127.0.0.1:5215';

export default defineConfig({
  testDir: '.',
  testMatch: /phase09-(support|auth|social|mobile|prepaid|memberships|rewards|game|wallet|checkout|owned-history|listings|admin-users|admin-roles|admin-providers|admin-loyalty|activities|published-content|legal|gear|navigation|coupons)\.spec\.ts/,
  timeout: process.env.SOCIALONE_PHASE09_POPULATED_MATRIX === '1' ? 60000 : 30000,
  reporter: 'list',
  outputDir: '../../.local-tools/phase09-support-results',
  use: { baseURL: origin, serviceWorkers: 'block' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: {
    command: 'node .output/server/index.mjs',
    cwd: '../../frontend',
    url: `${origin}/support`,
    env: { HOST: '127.0.0.1', PORT: '5215', NUXT_PUBLIC_API_BASE_URL: origin },
    timeout: 30000,
  },
});
