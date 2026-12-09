export const score = (i) => Math.round(100 * (0.3 * i.significance + 0.25 * i.consistency + 0.25 * i.confidence + 0.2 * i.impact))

export function downloadCsv(name, rows) {
  if (!rows.length) return
  // Prefix formula-like text so spreadsheets do not execute it
  const cell = (v) => `"${String(typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v).replace(/"/g, '""')}"`
  const text = [Object.keys(rows[0]), ...rows.map(Object.values)].map((r) => r.map(cell).join(',')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }))
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}
