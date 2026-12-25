import { CircleCheck } from "lucide-react"

import { cycleName } from "@/lib/ciclo"
import { formatDayMonth, formatLongDayMonth, formatSoles } from "@/lib/format"
import { pendingStatements, statementDates } from "@/lib/tarjeta"
import type { CardStatement } from "@/lib/use-records"
import { dueCountdown, StatusBadge } from "@/components/tarjeta/statement-status"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"

/** Lo que toca pagar de la tarjeta, con su botón. Sin nada pendiente, lo dice. */
export function PaymentCard({
  statements,
  onPay,
  className,
}: {
  statements: CardStatement[]
  onPay: (statement: CardStatement) => void
  className?: string
}) {
  const pending = pendingStatements(statements)
  const open = statements.find(({ status }) => status === "acumulando")

  if (pending.length === 0) {
    return (
      <Card aria-label="Pago de la tarjeta" className={className}>
        <div className="flex items-start gap-3 px-5 py-4 sm:px-6">
          <CircleCheck aria-hidden className="mt-0.5 size-6 shrink-0 text-earn" />
          <p className="text-pretty">
            <span className="font-bold">Tu tarjeta está al día.</span>
            {open
              ? ` El próximo corte es el ${formatLongDayMonth(statementDates(open.cycle).cutoff)} y se paga hasta el ${formatLongDayMonth(
                  statementDates(open.cycle).due
                )}.`
              : null}
          </p>
        </div>
      </Card>
    )
  }

  return (
    <Card aria-label="Pago de la tarjeta" className={className}>
      <ul>
        {pending.map((statement) => {
          const { first, cutoff } = statementDates(statement.cycle)
          return (
            <li
              key={statement.key}
              className="flex flex-col gap-4 border-t border-line px-5 py-5 first:border-t-0 sm:flex-row sm:items-center sm:gap-6 sm:px-6"
            >
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-extrabold leading-tight">Corte de {cycleName(statement.cycle)}</h2>
                <p className="mt-0.5 text-[0.9375rem] text-ink-soft">
                  Compras del {formatDayMonth(first)} al {formatDayMonth(cutoff)}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <StatusBadge statement={statement} />
                  <span className="text-[0.9375rem] font-semibold">{dueCountdown(statement.daysLeft)}</span>
                </div>
              </div>
              <div className="flex flex-col gap-3 sm:items-end">
                <p className="text-3xl font-extrabold leading-none">{formatSoles(statement.total)}</p>
                <Button onClick={() => onPay(statement)} className="w-full sm:w-auto">
                  Pagar tarjeta
                  <span className="sr-only">, corte de {cycleName(statement.cycle)}</span>
                </Button>
              </div>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
