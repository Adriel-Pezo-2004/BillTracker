import { cycleKey, type Cycle } from "@/lib/ciclo"

/** La tarjeta corta este día, inclusive, y se paga hasta DUE_DAY del mes siguiente. */
export const CUTOFF_DAY = 11
export const DUE_DAY = 5

/**
 * Primer corte que se paga desde la app. Los anteriores no tienen pago registrado
 * porque el botón no existía: se muestran, pero no cuentan como deuda.
 */
const FIRST_TRACKED = "2026-12"

const DAY_MS = 24 * 60 * 60 * 1000
/** Perú está en UTC-5 todo el año. */
const PERU_OFFSET_HOURS = 5

/** Día del calendario peruano como medianoche UTC, para comparar días sin horas. */
function peruDay(instant: Date) {
  const date = new Date(instant.getTime() - PERU_OFFSET_HOURS * 60 * 60 * 1000)
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
}

/** Corte en el que entra un cargo. El ciclo lleva el mes en que corta. */
export function statementOf(instant: Date): Cycle {
  const day = new Date(peruDay(instant))
  const closing = new Date(
    Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + (day.getUTCDate() > CUTOFF_DAY ? 1 : 0), 1)
  )
  return { year: closing.getUTCFullYear(), month: closing.getUTCMonth() + 1 }
}

/** Instantes entre los que caen los cargos de un corte, para consultar la base. */
export function statementRange({ year, month }: Cycle) {
  return {
    gte: new Date(Date.UTC(year, month - 2, CUTOFF_DAY + 1, PERU_OFFSET_HOURS)),
    lt: new Date(Date.UTC(year, month - 1, CUTOFF_DAY + 1, PERU_OFFSET_HOURS)),
  }
}

/** Fechas de un corte como días locales, solo para mostrarlas. */
export function statementDates({ year, month }: Cycle) {
  return {
    first: new Date(year, month - 2, CUTOFF_DAY + 1),
    cutoff: new Date(year, month - 1, CUTOFF_DAY),
    due: new Date(year, month, DUE_DAY),
  }
}

export function parseStatementKey(key: unknown): Cycle | null {
  const match = typeof key === "string" ? /^(\d{4})-(0[1-9]|1[0-2])$/.exec(key) : null
  return match ? { year: Number(match[1]), month: Number(match[2]) } : null
}

/** Cierra al terminar el día de corte. */
export function isClosed({ year, month }: Cycle, now: Date) {
  return peruDay(now) > Date.UTC(year, month - 1, CUTOFF_DAY)
}

/** 0 es hoy; negativo, ya venció. */
export function daysUntilDue({ year, month }: Cycle, now: Date) {
  return Math.round((Date.UTC(year, month, DUE_DAY) - peruDay(now)) / DAY_MS)
}

/** Los cortes anteriores al botón de pago pueden marcarse pagados sin tocar los ahorros. */
export function isTracked(cycle: Cycle) {
  return cycleKey(cycle) >= FIRST_TRACKED
}

/** Evita que sumar decimales deje S/ 100.30000000000001. */
export function roundCents(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export type Payment = { ciclo: string; monto: number; descontado: boolean; fecha: string }

export type StatementStatus = "acumulando" | "por-pagar" | "vencido" | "pagado" | "sin-registro"

export type Statement<T> = {
  key: string
  cycle: Cycle
  items: T[]
  total: number
  payment: Payment | null
  status: StatementStatus
  daysLeft: number
}

/** Un corte por mes con cargos, del más reciente al más antiguo. El actual va siempre. */
export function buildStatements<T extends { monto: number; fecha: string | null }>(
  charges: T[],
  payments: Payment[],
  now: Date
): Statement<T>[] {
  const current = statementOf(now)
  const groups = new Map<string, { cycle: Cycle; items: T[] }>([
    [cycleKey(current), { cycle: current, items: [] }],
  ])
  for (const charge of charges) {
    if (!charge.fecha) continue
    const cycle = statementOf(new Date(charge.fecha))
    const key = cycleKey(cycle)
    const group = groups.get(key)
    if (group) group.items.push(charge)
    else groups.set(key, { cycle, items: [charge] })
  }

  const paid = new Map(payments.map((payment) => [payment.ciclo, payment]))
  return Array.from(groups, ([key, { cycle, items }]) => {
    const payment = paid.get(key) ?? null
    const daysLeft = daysUntilDue(cycle, now)
    const total = roundCents(items.reduce((sum, item) => sum + item.monto, 0))
    const status: StatementStatus = payment
      ? "pagado"
      : !isClosed(cycle, now)
        ? "acumulando"
        : !isTracked(cycle)
          ? "sin-registro"
          : daysLeft < 0
            ? "vencido"
            : "por-pagar"
    return { key, cycle, items, total, payment, status, daysLeft }
  }).sort((a, b) => (a.key < b.key ? 1 : -1))
}

/** Lo que falta pagar de cortes cerrados, del más antiguo al más reciente. */
export function pendingStatements<T>(statements: Statement<T>[]) {
  return statements
    .filter(({ status, total }) => (status === "por-pagar" || status === "vencido") && total > 0)
    .reverse()
}

/** Si un corte resta del balance: lo pendiente y lo que se está acumulando. */
export function isDebt({ status }: Pick<Statement<unknown>, "status">) {
  return status === "acumulando" || status === "por-pagar" || status === "vencido"
}

export function totalDebt(statements: Statement<unknown>[]) {
  return roundCents(statements.filter(isDebt).reduce((sum, { total }) => sum + total, 0))
}

/** Lo que los pagos de la tarjeta bajaron de los ahorros. */
export function paidFromSavings(payments: Payment[]) {
  return roundCents(payments.reduce((sum, { monto, descontado }) => sum + (descontado ? monto : 0), 0))
}
