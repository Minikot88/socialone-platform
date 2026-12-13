import { defineConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default defineConfig((env) => ({
  ...viteConfig(env),
  test: { environment: 'jsdom', include: ['tests/**/*.test.ts'], restoreMocks: true },
}))
