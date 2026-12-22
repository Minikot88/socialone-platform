import { beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// Component tests without a Nuxt app still need a fresh store container.
beforeEach(() => { setActivePinia(createPinia()) })
