import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';

const localChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 3,
  retries: 0,
  reporter: 'list',
  projects: [
    { name: 'browser', testIgnore: /v49-screen-matrix\.spec\.ts/ },
    { name: 'screen-matrix', testMatch: /v49-screen-matrix\.spec\.ts/, dependencies: ['browser'] },
  ],
  use: {
    baseURL: 'http://127.0.0.1:3000',
    serviceWorkers: 'block',
    ...(existsSync(localChrome) ? { launchOptions: { executablePath: localChrome } } : {}),
  },
  webServer: [
    { command: 'pnpm --filter @socialone/backend dev:api', url: 'http://127.0.0.1:3001/v1/health', reuseExistingServer: !process.env.CI, timeout: 60000 },
    { command: 'pnpm --filter @socialone/frontend dev', url: 'http://127.0.0.1:3000/', reuseExistingServer: !process.env.CI, timeout: 120000 },
  ],
});
