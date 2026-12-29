import { defineConfig } from '@playwright/test';
import { resolve } from 'node:path';

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.matrix.ts',
  workers: 2,
  timeout: 45_000,
  outputDir: '../../.local-tools/phase09-acceptance-closure/F-12/playwright-results',
  reporter: [
    ['list'],
    ['json', { outputFile: resolve('.local-tools/phase09-acceptance-closure/F-12/account-report.json') }],
  ],
  use: {
    baseURL: 'http://127.0.0.1:55950',
    viewport: { width: 320, height: 720 },
    locale: 'th-TH',
    serviceWorkers: 'block',
  },
  projects: (['chromium', 'firefox', 'webkit'] as const)
    .map(browserName => ({ name: browserName, use: { browserName } })),
});
