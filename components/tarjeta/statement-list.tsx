"use client"

import * as React from "react"
import { ChevronDown, Undo2 } from "lucide-react"

import { cycleName } from "@/lib/ciclo"
import { formatDayMonth, formatSoles, plural } from "@/lib/format"
import { byNewest, totalsByType, type Movement } from "@/lib/movimientos"
import { statementDates } from "@/lib/tarjeta"
import type { CardStatement } from "@/lib/use-records"
import { cn } from "@/lib/utils"
import { TypeBreakdown } from "@/components/dashboard/type-breakdown"
import { InlineConfirm, MovementRow, type RowActions } from "@/components/movimientos/movement-row"
import { StatusBadge } from "@/components/tarjeta/statement-status"
import { Button } from "@/components/ui/button"
import { CardBand } from "@/components/ui/card"

type StatementActions = RowActions & {
  onPay: (statement: CardStatement) => void
  /** Devuelve `false` si no se pudo anular. */
  onUndo: (statement: CardStatement) => Promise<boolean>
}

const headingId = (key: string) => `corte-${key}`

/** Lleva a un corte de la lista, por ejemplo desde el gráfico. */
export function focusStatement(key: string) {
  const button = document.getElementById(headingId(key))
  button?.scrollIntoView({ block: "start" })
  button?.focus({ preventScroll: true })
}

function StatementDetail({ statement, onPay, onUndo, ...actions }: { statement: CardStatement } & StatementActions) {
  const [confirming, setConfirming] = React.useState(false)
  const [undoing, setUndoing] = React.useState(false)
  const { status, items, payment, total } = statement
  const canPay = total > 0 && (status === "por-pagar" || status === "vencido" || status === "sin-registro")

  const undo = async () => {
    setUndoing(true)
    const undone = await onUndo(statement)
    setUndoing(false)
    if (undone) {
      setConfirming(false)
      focusStatement(statement.key)
    }
  }

  return (
    <div className="border-t border-line">
      {items.length === 0 ? (
        <p className="px-5 py-5 text-ink-soft sm:px-6">Todavía no hay cargos en este corte.</p>
      ) : (
        <>
          <div className="grid items-start gap-6 px-5 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-10">
            <div className="min-w-0">
              <h3 className="mb-3 font-bold">En qué se fue</h3>
              <TypeBreakdown entries={totalsByType(items)} emptyTypes={[]} barClass="bg-data-card" />
            </div>
            {canPay ? (
              <Button
                variant={status === "sin-registro" ? "outline" : "default"}
                onClick={() => onPay(statement)}
                className="w-full lg:w-auto"
              >
                {status === "sin-registro" ? "Registrar pago" : `Pagar ${formatSoles(total)}`}
              </Button>
            ) : null}
            {status === "pagado" && !confirming ? (
              <Button variant="outline" onClick={() => setConfirming(true)} className="w-full lg:w-auto">
                <Undo2 aria-hidden />
                Anular pago
              </Button>
            ) : null}
          </div>
          {confirming ? (
            <div className="@container -mt-4 px-5 pb-5 sm:px-6">
              <InlineConfirm
                question={
                  payment?.descontado
                    ? `¿Anular este pago? ${formatSoles(payment.monto)} volverán a tus ahorros.`
                    : "¿Anular este pago? El corte volverá a quedar sin pago registrado."
                }
                confirmLabel="Anular pago"
                busyLabel="Anulando…"
                busy={undoing}
                onKeep={() => setConfirming(false)}
                onConfirm={undo}
              />
            </div>
          ) : null}
          <CardBand className="text-[0.9375rem] text-ink-soft">
            {plural(items.length, "cargo", "cargos")}
            {status === "pagado" ? <span>Anula el pago si necesitas corregir alguno.</span> : null}
          </CardBand>
          <ul>
            {byNewest(items).map((item: Movement) => (
              <MovementRow key={item.id} kind="tarjeta" item={item} locked={status === "pagado"} {...actions} />
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

/** Todos los cortes, del más reciente al más antiguo. Cada uno se abre para ver sus cargos. */
export function StatementList({
  statements,
  openKey,
  onToggle,
  ...actions
}: {
  statements: CardStatement[]
  openKey: string | null
  onToggle: (key: string | null) => void
} & StatementActions) {
  return (
    <ul>
      {statements.map((statement) => {
        const isOpen = openKey === statement.key
        const { first, cutoff } = statementDates(statement.cycle)
        const panelId = `detalle-${statement.key}`
        return (
          <li key={statement.key} className="border-t border-line">
            <h3>
              <button
                id={headingId(statement.key)}
                type="button"
                aria-expanded={isOpen}
                aria-controls={isOpen ? panelId : undefined}
                onClick={() => onToggle(isOpen ? null : statement.key)}
                className="grid w-full scroll-mt-4 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 px-5 py-4 text-left -outline-offset-4 transition-colors duration-150 hover:bg-sunken sm:grid-cols-[minmax(0,1fr)_auto_8.5rem_auto] sm:gap-x-5 sm:px-6"
              >
                <span className="min-w-0">
                  <span className="block text-lg font-bold leading-tight first-letter:uppercase">
                    {cycleName(statement.cycle)}
                  </span>
                  <span className="mt-0.5 block text-[0.9375rem] font-normal text-ink-soft">
                    {formatDayMonth(first)} – {formatDayMonth(cutoff)}
                  </span>
                </span>
                <StatusBadge
                  statement={statement}
                  className="max-sm:order-last max-sm:col-span-full max-sm:mt-2.5"
                />
                <span className="whitespace-nowrap text-right text-xl font-extrabold tabular-nums">
                  {formatSoles(statement.total)}
                </span>
                <ChevronDown
                  aria-hidden
                  className={cn("size-5 shrink-0 text-ink-soft transition-transform duration-150", isOpen && "rotate-180")}
                />
              </button>
            </h3>
            {isOpen ? (
              <div id={panelId}>
                <StatementDetail statement={statement} {...actions} />
              </div>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
