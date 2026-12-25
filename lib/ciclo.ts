import { format } from "date-fns"
import { es } from "date-fns/locale"

import { formatDayMonth, parseDate } from "@/lib/format"

/**
 * Mes contable de ingresos y gastos: va del día 11 al 10 del mes siguiente. La tarjeta
 * tiene su propio corte (ver lib/tarjeta.ts). `month` es de 1 a 12.
 */
export type Cycle = { year: number; month: number }

const LAST_DAY = 10

export function cycleOf(date: Date): Cycle {
  const start =
    date.getDate() <= LAST_DAY ? new Date(date.getFullYear(), date.getMonth() - 1, 1) : date
  return { year: start.getFullYear(), month: start.getMonth() + 1 }
}

/** "2026-12", ordenable como texto. */
export function cycleKey({ year, month }: Cycle) {
  return `${year}-${String(month).padStart(2, "0")}`
}

/** "diciembre 2026" */
export function cycleName({ year, month }: Cycle) {
  return format(new Date(year, month - 1, 1), "MMMM yyyy", { locale: es })
}

export function cycleBounds({ year, month }: Cycle) {
  return {
    first: new Date(year, month - 1, LAST_DAY + 1),
    last: new Date(year, month, LAST_DAY),
  }
}

/** "11 dic – 10 ene" */
export function cycleRange(cycle: Cycle) {
  const { first, last } = cycleBounds(cycle)
  return `${formatDayMonth(first)} – ${formatDayMonth(last)}`
}

export type CycleGroup<T> = { key: string; cycle: Cycle | null; items: T[] }

/** Agrupa por ciclo respetando el orden en que llegan los registros. */
export function groupByCycle<T extends { fecha: string | null }>(items: T[]): CycleGroup<T>[] {
  const groups = new Map<string, CycleGroup<T>>()
  for (const item of items) {
    const date = parseDate(item.fecha)
    const cycle = date ? cycleOf(date) : null
    const key = cycle ? cycleKey(cycle) : "sin-fecha"
    const group = groups.get(key)
    if (group) group.items.push(item)
    else groups.set(key, { key, cycle, items: [item] })
  }
  return Array.from(groups.values())
}
