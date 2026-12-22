import { describe, expect, it } from 'vitest'
import { adminRowsCsv } from '../app/features/reference-review/preview/admin-csv'

describe('preview admin CSV', () => {
  it('escapes quotes, newlines and spreadsheet formulas', () => {
    const csv = adminRowsCsv([{ id: 'A1', name: '=1+1', detail: 'a,"b"\nc', amount: '10', status: 'draft', updated: 'now' }])
    expect(csv).toContain(`"'=1+1"`)
    expect(csv).toContain('"a,""b""\nc"')
    expect(csv).toContain('"id","name","detail","amount","status","updated"')
  })
})
