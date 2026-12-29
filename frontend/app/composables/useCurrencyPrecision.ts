import { formatConfiguredMinorUnits } from '~/utils/money'
import type { InjectionKey } from 'vue'
import { inject, provide } from 'vue'

type CurrencyFormatter = (minor: string | bigint, currency: string, locale?: string) => string
const currencyFormatterKey: InjectionKey<CurrencyFormatter> = Symbol('currency-precision')

/** Load master precision once for the application and share it with descendants. */
export function provideCurrencyPrecision(): CurrencyFormatter {
  const { $api } = useNuxtApp()
  const { data } = useAsyncData('currency-precision', async () => {
    const units: Record<string, number> = {}
    for (let page = 1; ; page++) {
      const result = await $api.getJson<{ data: Array<{ code: string; minor_unit: number }>; total: number }>(
        `v1/master-data/currencies?page=${page}&pageSize=100`,
      )
      for (const row of result.data) {
        if (/^[A-Z]{3}$/.test(row.code) && Number.isInteger(row.minor_unit) && row.minor_unit >= 0 && row.minor_unit <= 4) units[row.code] = row.minor_unit
      }
      if (!result.data.length || page * 100 >= result.total) return units
    }
  })
  const format: CurrencyFormatter = (minor, currency, locale = 'th-TH') => formatConfiguredMinorUnits(String(minor), currency, data.value ?? {}, locale)
  provide(currencyFormatterKey, format)
  return format
}

export function useCurrencyPrecision(): CurrencyFormatter {
  return inject(currencyFormatterKey, (minor, currency, locale) => formatConfiguredMinorUnits(String(minor), currency, {}, locale))
}
