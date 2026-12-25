import { CalendarClock, CircleCheck, CircleDashed, History, TriangleAlert, type LucideIcon } from "lucide-react"

import { formatDayMonth } from "@/lib/format"
import { statementDates, type StatementStatus } from "@/lib/tarjeta"
import type { CardStatement } from "@/lib/use-records"
import { Badge, type BadgeTone } from "@/components/ui/badge"

const STATUS: Record<StatementStatus, { icon: LucideIcon; tone: BadgeTone }> = {
  acumulando: { icon: CircleDashed, tone: "neutral" },
  "por-pagar": { icon: CalendarClock, tone: "info" },
  vencido: { icon: TriangleAlert, tone: "bad" },
  pagado: { icon: CircleCheck, tone: "good" },
  "sin-registro": { icon: History, tone: "neutral" },
}

export function statusText({ status, cycle, payment }: CardStatement) {
  const { cutoff, due } = statementDates(cycle)
  switch (status) {
    case "acumulando":
      return `Corta el ${formatDayMonth(cutoff)}`
    case "por-pagar":
      return `Vence el ${formatDayMonth(due)}`
    case "vencido":
      return `Venció el ${formatDayMonth(due)}`
    case "pagado":
      return payment?.descontado ? `Pagado el ${formatDayMonth(new Date(payment.fecha))}` : "Pagado"
    case "sin-registro":
      return "Sin pago registrado"
  }
}

export function StatusBadge({ statement, className }: { statement: CardStatement; className?: string }) {
  const { icon: Icon, tone } = STATUS[statement.status]
  return (
    <Badge tone={tone} className={className}>
      <Icon aria-hidden />
      {statusText(statement)}
    </Badge>
  )
}

/** "quedan 11 días", "vence hoy", "hace 3 días" */
export function dueCountdown(daysLeft: number) {
  if (daysLeft === 0) return "vence hoy"
  if (daysLeft === 1) return "vence mañana"
  if (daysLeft > 1) return `quedan ${daysLeft} días`
  return daysLeft === -1 ? "venció ayer" : `venció hace ${-daysLeft} días`
}
