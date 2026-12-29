export function fmtINR(value: number | null | undefined, compact = true): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '₹0'
  const sign = value < 0 ? '-' : ''
  const abs = Math.abs(value)
  if (compact) {
    if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`
    if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`
  }
  return `${sign}₹${Math.round(abs).toLocaleString('en-IN')}`
}

export function fmtPct(value: number | null | undefined, showPlus = false): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '0.0%'
  const prefix = showPlus && value > 0 ? '+' : ''
  return `${prefix}${value.toFixed(1)}%`
}

export function fmtShortDate(iso: string): string {
  const d = new Date(iso + (iso.length === 10 ? 'T00:00:00' : ''))
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ')
}
