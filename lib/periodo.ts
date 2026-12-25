import {
  endOfWeek,
  isSameDay,
  isSameWeek,
  isWithinInterval,
  parseISO,
  startOfWeek,
} from "date-fns"

import { cycleBounds, cycleKey, cycleName, cycleOf, cycleRange, type Cycle } from "@/lib/ciclo"
import { formatDayMonth, formatLongDate, formatShortDate, parseDate } from "@/lib/format"

export type PeriodType = "dia" | "semana" | "mes" | "año" | "rango"

export type Period = {
  type: PeriodType
  day: string
  /** Clave de ciclo, "2026-12". */
  month: string
  year: string
  start: string
  end: string
}

export const EMPTY_PERIOD: Period = { type: "mes", day: "", month: "", year: "", start: "", end: "" }

export const PERIOD_TYPES: { value: PeriodType; label: string }[] = [
  { value: "dia", label: "Día" },
  { value: "semana", label: "Semana" },
  { value: "mes", label: "Mes" },
  { value: "año", label: "Año" },
  { value: "rango", label: "Rango" },
]

const PERU_OFFSET_MINUTES = -5 * 60

/**
 * Fecha cuyos campos locales (día, hora) son los de Perú, esté donde esté el
 * dispositivo. Compárala solo con otras fechas en ese mismo reloj, no con instantes.
 */
export function toPeruClock(value: string | Date) {
  const date = new Date(value)
  // getTimezoneOffset() es UTC menos hora local: sumarlo lleva a UTC.
  date.setMinutes(date.getMinutes() + date.getTimezoneOffset() + PERU_OFFSET_MINUTES)
  return date
}

export function parseCycleKey(key: string): Cycle {
  const [year, month] = key.split("-").map(Number)
  return { year, month }
}

/** Un período sin valor elegido no filtra. "Semana" siempre es la actual. */
export function isPeriodSet(period: Period) {
  switch (period.type) {
    case "dia":
      return period.day !== ""
    case "semana":
      return true
    case "mes":
      return period.month !== ""
    case "año":
      return period.year !== ""
    case "rango":
      return period.start !== "" && period.end !== ""
  }
}

export function filterByPeriod<T extends { fecha: string | null }>(items: T[], period: Period, now: Date) {
  return items.filter((item) => {
    if (!item.fecha) return false
    if (!isPeriodSet(period)) return true
    const date = toPeruClock(item.fecha)

    switch (period.type) {
      case "dia":
        return isSameDay(date, new Date(`${period.day}T00:00:00`))
      case "semana":
        return isSameWeek(date, toPeruClock(now), { weekStartsOn: 1 })
      case "mes":
        return cycleKey(cycleOf(date)) === period.month
      case "año":
        return cycleOf(date).year === Number(period.year)
      case "rango":
        return isWithinInterval(date, {
          start: new Date(`${period.start}T00:00:00`),
          end: new Date(`${period.end}T23:59:59.999`),
        })
    }
  })
}

/** Ciclos y años con registros, del más reciente al más antiguo. */
export function availablePeriods(items: { fecha: string | null }[]) {
  const months = new Set<string>()
  const years = new Set<number>()
  for (const item of items) {
    if (!parseDate(item.fecha)) continue
    const cycle = cycleOf(toPeruClock(item.fecha as string))
    months.add(cycleKey(cycle))
    years.add(cycle.year)
  }
  return {
    months: Array.from(months)
      .sort()
      .reverse()
      .map((key) => {
        const cycle = parseCycleKey(key)
        return { value: key, label: `${cycleName(cycle)} (${cycleRange(cycle)})` }
      }),
    years: Array.from(years)
      .sort((a, b) => b - a)
      .map(String),
  }
}

export function describePeriod(period: Period, now: Date) {
  if (!isPeriodSet(period)) return "Todos tus registros"

  switch (period.type) {
    case "dia":
      return formatLongDate(parseISO(period.day))
    case "semana": {
      const today = toPeruClock(now)
      const first = startOfWeek(today, { weekStartsOn: 1 })
      const last = endOfWeek(today, { weekStartsOn: 1 })
      return `Esta semana, del ${formatDayMonth(first)} al ${formatShortDate(last)}`
    }
    case "mes": {
      const cycle = parseCycleKey(period.month)
      return `Ciclo de ${cycleName(cycle)}, del ${cycleRange(cycle).replace(" – ", " al ")}`
    }
    case "año": {
      const year = Number(period.year)
      const { first } = cycleBounds({ year, month: 1 })
      const { last } = cycleBounds({ year, month: 12 })
      return `Año ${year}, del ${formatShortDate(first)} al ${formatShortDate(last)}`
    }
    case "rango": {
      const [first, last] = [period.start, period.end].sort()
      return `Del ${formatShortDate(parseISO(first))} al ${formatShortDate(parseISO(last))}`
    }
  }
}
