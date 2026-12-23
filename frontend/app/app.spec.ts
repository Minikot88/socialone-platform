import { mountSuspended } from '@nuxt/test-utils/runtime';
import { describe, expect, it } from 'vitest';
import App from './app.vue';

describe('Nuxt foundation', () => {
  it('mounts the Nuxt route outlet', async () => {
    const wrapper = await mountSuspended(App, { global: { stubs: { NuxtPage: { template: '<div data-testid="route-outlet" />' } } } });
    expect(wrapper.find('[data-testid="route-outlet"]').exists()).toBe(true);
  });
});
