import { format } from "date-fns"
import { es } from "date-fns/locale"

const NBSP = "\u00A0"
const MINUS = "\u2212"

/** toFixed + separador de miles. Determinista: mismo texto en servidor y navegador. */
export function formatNumber(value: number, decimals = 2) {
  if (!Number.isFinite(value)) return "—"
  const fixed = value.toFixed(decimals)
  const isNegative = Number(fixed) < 0
  const [integer, fraction] = fixed.replace("-", "").split(".")
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
  return `${isNegative ? MINUS : ""}${grouped}${fraction ? `.${fraction}` : ""}`
}

export function formatSoles(value: number) {
  const text = formatNumber(value)
  return text.startsWith(MINUS) ? `${MINUS}S/${NBSP}${text.slice(1)}` : `S/${NBSP}${text}`
}

export function formatPercent(ratio: number) {
  if (ratio > 0 && ratio < 0.01) return "<1%"
  return `${formatNumber(ratio * 100, 0)}%`
}

export function parseDate(fecha: string | null) {
  if (!fecha) return null
  const date = new Date(fecha)
  return Number.isNaN(date.getTime()) ? null : date
}

/** "24 dic 2026" */
export function formatShortDate(date: Date) {
  return format(date, "d MMM yyyy", { locale: es })
}

/** "24 de diciembre de 2026" */
export function formatLongDate(date: Date) {
  return format(date, "d 'de' MMMM 'de' yyyy", { locale: es })
}

/** "11 dic" */
export function formatDayMonth(date: Date) {
  return format(date, "d MMM", { locale: es })
}

/** "10 de enero" */
export function formatLongDayMonth(date: Date) {
  return format(date, "d 'de' MMMM", { locale: es })
}

export function plural(count: number, one: string, many: string) {
  return `${formatNumber(count, 0)} ${count === 1 ? one : many}`
}
