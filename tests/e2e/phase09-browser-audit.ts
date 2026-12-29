import { expect, test as base } from '@playwright/test';

// These statuses are deliberately returned by the isolated action fixtures.
const expectedApiFailures = new Set([401, 403, 404, 405, 409, 503]);

export const test = base.extend<{ auditRuntime: void }>({
  auditRuntime: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      const content = message.text();
      const assetStatus = content.match(/Failed to load resource: the server responded with a status of (\d{3})/i);
      if (assetStatus && expectedApiFailures.has(Number(assetStatus[1]))) return;
      if (message.type() === 'error' || (message.type() === 'warning' && /hydrat(?:e|ion).*(?:mismatch|does not match)|mismatch.*hydrat/i.test(content))) {
        errors.push(`console ${content}`);
      }
    });
    page.on('requestfailed', request => {
      const path = new URL(request.url()).pathname;
      const failure = request.failure()?.errorText;
      if (path.startsWith('/v1/') && !/ERR_ABORTED|NS_BINDING_ABORTED|cancelled|canceled/i.test(failure ?? '')) {
        errors.push(`API transport failure ${request.method()} ${path}`);
      }
    });
    page.on('response', response => {
      const path = new URL(response.url()).pathname;
      if (path.startsWith('/v1/') && response.status() >= 400 && !expectedApiFailures.has(response.status())) {
        errors.push(`HTTP ${response.status()} ${response.request().method()} ${path}`);
      }
    });
    await use();
    expect(errors, 'Unexpected browser, API or hydration errors').toEqual([]);
  }, { auto: true }],
});

export { expect };
