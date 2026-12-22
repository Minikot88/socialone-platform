import { defineConfig } from 'vitest/config'
import viteConfig from './vite.legacy.config.ts'

export default defineConfig((env) => ({
  ...viteConfig(env),
  test: { environment: 'jsdom', include: ['tests/**/*.test.ts'], restoreMocks: true, setupFiles: ['tests/setup-pinia.ts'] },
}))
