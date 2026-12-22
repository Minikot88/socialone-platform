import { afterEach, expect, it } from 'vitest'
import { createApplication } from '../legacy/application'

afterEach(() => {
  document.documentElement.lang = 'th'
  document.documentElement.dir = 'ltr'
  window.history.replaceState({}, '', '/')
})

it('keeps the requested locale and RTL direction on an unknown localized route', async () => {
  const application = await createApplication('/ar/qa-responsive-missing-page')

  expect(application.router.currentRoute.value.params.locale).toBe('ar')
  expect(application.i18n.global.locale.value).toBe('ar')
  expect(document.documentElement.lang).toBe('ar')
  expect(document.documentElement.dir).toBe('rtl')
  expect(application.router.currentRoute.value.matched.at(-1)?.path).toContain(':pathMatch')
})
