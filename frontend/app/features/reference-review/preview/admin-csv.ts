import type { AdminDemoRow } from './admin-data'

// Quote spreadsheet cells and neutralize formula prefixes in user-entered text.
export function adminRowsCsv(rows: AdminDemoRow[]): string {
  const cell = (value: string) => {
    const safe = /^[\s]*[=+@\-\t\r]/u.test(value) ? `'${value}` : value
    return `"${safe.replace(/"/g, '""')}"`
  }
  return [['id', 'name', 'detail', 'amount', 'status', 'updated'],
    ...rows.map(row => [row.id, row.name, row.detail, row.amount, row.status, row.updated])]
    .map(row => row.map(cell).join(',')).join('\r\n')
}
