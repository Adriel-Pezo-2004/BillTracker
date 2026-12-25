import { addDays, addMonths, differenceInCalendarDays, format, parseISO } from "date-fns"
import { es } from "date-fns/locale"

import { cycleKey, cycleName, cycleOf, cycleRange } from "@/lib/ciclo"
import { formatLongDate } from "@/lib/format"
import { filterByPeriod, isPeriodSet, parseCycleKey, toPeruClock, type Period } from "@/lib/periodo"
import { roundCents } from "@/lib/tarjeta"

type Entry = { fecha: string | null; monto: number }

export type TrendBucket = {
  key: string
  label: string
  tick: string
  subtick?: string
  ingreso: number
  gasto: number
  pago: number
  /** Ahorros al terminar el tramo. */
  ahorros: number
}

/** Un rango de hasta dos meses se lee por día; uno más largo, por mes. */
const MAX_DAYS = 62

function isDaily(period: Period) {
  if (!isPeriodSet(period) || period.type === "año") return false
  if (period.type !== "rango") return true
  return Math.abs(differenceInCalendarDays(parseISO(period.end), parseISO(period.start))) < MAX_DAYS
}

const DAILY = {
  keyOf: (fecha: string) => format(toPeruClock(fecha), "yyyy-MM-dd"),
  next: (key: string) => format(addDays(parseISO(key), 1), "yyyy-MM-dd"),
  describe: (key: string, isFirst: boolean) => {
    const day = parseISO(key)
    return {
      label: formatLongDate(day),
      tick: String(day.getDate()),
      subtick: isFirst || day.getDate() === 1 ? format(day, "MMM", { locale: es }) : undefined,
    }
  },
}

const MONTHLY = {
  keyOf: (fecha: string) => cycleKey(cycleOf(toPeruClock(fecha))),
  next: (key: string) => format(addMonths(parseISO(`${key}-01`), 1), "yyyy-MM"),
  describe: (key: string, isFirst: boolean) => {
    const cycle = parseCycleKey(key)
    return {
      label: `${cycleName(cycle)} (${cycleRange(cycle)})`,
      tick: format(parseISO(`${key}-01`), "MMM", { locale: es }),
      subtick: isFirst || cycle.month === 1 ? String(cycle.year) : undefined,
    }
  },
}

/**
 * Ingresos, gastos y pagos de tarjeta del período, por mes contable o por día, sin saltarse
 * los tramos vacíos. `gastos` puede venir filtrado por tipo; los ahorros usan siempre todo.
 */
export function buildTrend(
  records: { ingresos: Entry[]; gastos: Entry[]; pagos: Entry[] },
  period: Period,
  now: Date,
  gastosVisibles: Entry[] = records.gastos
): TrendBucket[] {
  const { keyOf, next, describe } = isDaily(period) ? DAILY : MONTHLY

  const sums = (entries: Entry[]) => {
    const totals = new Map<string, number>()
    for (const { fecha, monto } of entries) {
      const key = fecha ? keyOf(fecha) : ""
      totals.set(key, (totals.get(key) ?? 0) + monto)
    }
    return totals
  }

  const keys = [...records.ingresos, ...records.gastos, ...records.pagos].filter(({ fecha }) => fecha !== null)
  const inPeriod = filterByPeriod(keys, period, now)
    .map(({ fecha }) => keyOf(fecha as string))
    .sort()
  if (inPeriod.length === 0) return []
  const [first, last] = [inPeriod[0], inPeriod[inPeriod.length - 1]]

  const net = sums([
    ...records.ingresos,
    ...[...records.gastos, ...records.pagos].map(({ fecha, monto }) => ({ fecha, monto: -monto })),
  ])
  // Lo anterior al período, y lo que no tiene fecha, ya estaba en los ahorros.
  let ahorros = 0
  net.forEach((monto, key) => {
    if (key < first) ahorros += monto
  })

  const [ingresos, gastos, pagos] = [records.ingresos, gastosVisibles, records.pagos].map(sums)
  const buckets: TrendBucket[] = []
  for (let key = first; key <= last; key = next(key)) {
    ahorros += net.get(key) ?? 0
    buckets.push({
      key,
      ...describe(key, key === first),
      ingreso: roundCents(ingresos.get(key) ?? 0),
      gasto: roundCents(gastos.get(key) ?? 0),
      pago: roundCents(pagos.get(key) ?? 0),
      ahorros: roundCents(ahorros),
    })
  }
  return buckets
}
