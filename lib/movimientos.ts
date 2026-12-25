import { Banknote, CreditCard, ReceiptText, type LucideIcon } from "lucide-react"

import { parseDate } from "@/lib/format"

export type Kind = "ingreso" | "gasto" | "tarjeta"

/** Forma común de un registro en la interfaz; cada API nombra distinto su monto. */
export type Movement = {
  id: string
  nombre: string
  monto: number
  tipo: string
  fecha: string | null
}

export type MovementValues = { nombre: string; monto: number; tipo: string }

export const TIPOS_INGRESO = ["Mesada", "Tareas", "Desarrollo", "Taxi", "Otros"]

export const TIPOS_GASTO = [
  "Banco",
  "Gasolina",
  "Comisión ID",
  "Gerita",
  "Camila",
  "Ximena",
  "Otros",
  "IA",
  "Comida",
  "Ocio",
]

type KindInfo = {
  title: string
  /** Nombre corto para el selector del móvil. */
  short: string
  one: string
  createTitle: string
  editTitle: string
  allTitle: string
  saved: string
  removed: string
  emptyTitle: string
  emptyBody: string
  icon: LucideIcon
  swatch: string
  tipos: string[]
  endpoint: string
  amountField: "ingresos" | "gasto"
  /** Cómo mueve el balance total. */
  effect: 1 | -1
}

export const KINDS: Record<Kind, KindInfo> = {
  ingreso: {
    title: "Ingresos",
    short: "Ingresos",
    one: "el ingreso",
    createTitle: "Nuevo ingreso",
    editTitle: "Editar ingreso",
    allTitle: "Todos los ingresos",
    saved: "Ingreso guardado.",
    removed: "Ingreso eliminado.",
    emptyTitle: "Aún no hay ingresos",
    emptyBody: "Registra lo que recibes para saber con cuánto cuentas.",
    icon: Banknote,
    swatch: "bg-data-income",
    tipos: TIPOS_INGRESO,
    endpoint: "/api/ingresos",
    amountField: "ingresos",
    effect: 1,
  },
  gasto: {
    title: "Gastos",
    short: "Gastos",
    one: "el gasto",
    createTitle: "Nuevo gasto",
    editTitle: "Editar gasto",
    allTitle: "Todos los gastos",
    saved: "Gasto guardado.",
    removed: "Gasto eliminado.",
    emptyTitle: "Aún no hay gastos",
    emptyBody: "Anota lo que pagas para ver en qué se va tu dinero.",
    icon: ReceiptText,
    swatch: "bg-data-expense",
    tipos: TIPOS_GASTO,
    endpoint: "/api/gastos",
    amountField: "gasto",
    effect: -1,
  },
  tarjeta: {
    title: "Tarjeta de crédito",
    short: "Tarjeta",
    one: "el cargo",
    createTitle: "Nuevo cargo a la tarjeta",
    editTitle: "Editar cargo a la tarjeta",
    allTitle: "Todos los cargos a la tarjeta",
    saved: "Cargo a la tarjeta guardado.",
    removed: "Cargo a la tarjeta eliminado.",
    emptyTitle: "Aún no hay cargos",
    emptyBody: "Registra lo que pagas con tarjeta para saber cuánto deberás al cerrar el ciclo.",
    icon: CreditCard,
    swatch: "bg-data-card",
    tipos: TIPOS_GASTO,
    endpoint: "/api/tarjeta-credito",
    amountField: "gasto",
    effect: -1,
  },
}

type RawMovement = {
  id: string
  nombre?: string | null
  tipo?: string | null
  fecha?: string | null
  createdAt?: string | null
  monto?: number | null
  ingresos?: number | null
  gasto?: number | null
}

export function toMovement(raw: RawMovement): Movement {
  return {
    id: raw.id,
    nombre: raw.nombre || "Sin nombre",
    monto: Number(raw.monto ?? raw.ingresos ?? raw.gasto ?? 0),
    tipo: raw.tipo || "Otros",
    fecha: raw.fecha ?? raw.createdAt ?? null,
  }
}

export function toBody(kind: Kind, { nombre, monto, tipo }: MovementValues) {
  return { nombre, [KINDS[kind].amountField]: monto, tipo }
}

export function sumMontos(items: Movement[]) {
  return items.reduce((total, item) => total + item.monto, 0)
}

/** Más recientes primero; los que no tienen fecha, al final. */
export function byNewest(items: Movement[]) {
  const time = (item: Movement) => parseDate(item.fecha)?.getTime() ?? -Infinity
  return items.slice().sort((a, b) => (time(a) === time(b) ? 0 : time(b) - time(a)))
}

/** Total por tipo, de mayor a menor. Los tipos en cero no aparecen. */
export function totalsByType(items: Movement[]) {
  const totals = new Map<string, number>()
  for (const item of items) totals.set(item.tipo, (totals.get(item.tipo) ?? 0) + item.monto)
  return Array.from(totals, ([tipo, monto]) => ({ tipo, monto }))
    .filter((entry) => entry.monto !== 0)
    .sort((a, b) => b.monto - a.monto)
}
