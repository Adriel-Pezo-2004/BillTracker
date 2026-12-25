"use client"

import * as React from "react"
import { Check } from "lucide-react"

import { cycleName } from "@/lib/ciclo"
import { formatDayMonth, formatNumber, formatSoles, plural } from "@/lib/format"
import { isTracked, roundCents, statementDates } from "@/lib/tarjeta"
import type { CardStatement } from "@/lib/use-records"
import { Button } from "@/components/ui/button"
import { Dialog, DialogBody, DialogClose, DialogContent, DialogHeader } from "@/components/ui/dialog"
import { RadioStrip } from "@/components/ui/field"
import { Meter } from "@/components/ui/meter"
import { Notice } from "@/components/ui/notice"

type PayFormProps = {
  statement: CardStatement
  savings: number
  /** Devuelve el mensaje de error, o `null` si quedó pagado. */
  onPay: (statement: CardStatement, descontar: boolean) => Promise<string | null>
  onClose: () => void
}

function PayForm({ statement, savings, onPay, onClose }: PayFormProps) {
  const tracked = isTracked(statement.cycle)
  const [mode, setMode] = React.useState<"descontar" | "marcar">(tracked ? "descontar" : "marcar")
  const [paying, setPaying] = React.useState(false)
  const [failure, setFailure] = React.useState<string | null>(null)
  const deducts = mode === "descontar"
  const after = roundCents(savings - statement.total)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setFailure(null)
    setPaying(true)
    const error = await onPay(statement, deducts)
    if (error) {
      setFailure(error)
      setPaying(false)
    } else {
      onClose()
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 px-4 pb-4 sm:px-6 sm:pb-6">
      {failure ? <Notice tone="error">{failure}</Notice> : null}
      {tracked ? null : (
        <div>
          <RadioStrip
            legend="¿Cómo lo registramos?"
            name="modo-pago"
            value={mode}
            onChange={setMode}
            options={[
              { value: "marcar", label: "Ya lo pagué" },
              { value: "descontar", label: "Descontar ahora" },
            ]}
          />
          <p className="mt-2 text-pretty text-[0.9375rem] text-ink-soft">
            {deducts
              ? "Resta el total de tus ahorros. Elígelo si nunca lo anotaste como gasto."
              : "Solo lo marca como pagado. Tus ahorros no cambian."}
          </p>
        </div>
      )}
      {deducts ? (
        <Meter label="Tus ahorros quedarán en" unit="S/" value={formatNumber(after)} sources="">
          <p className="font-mono tabular-nums">
            {formatSoles(savings)} − {formatNumber(statement.total)}
          </p>
        </Meter>
      ) : null}
      {deducts && after < 0 ? (
        <p className="text-pretty font-semibold">Este pago es mayor que tus ahorros: quedarán en negativo.</p>
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" busy={paying} busyLabel="Registrando…" className="sm:flex-1">
          <Check aria-hidden />
          {deducts ? `Pagar ${formatSoles(statement.total)}` : "Marcar como pagado"}
        </Button>
        <DialogClose asChild>
          <Button variant="outline" disabled={paying}>
            Cancelar
          </Button>
        </DialogClose>
      </div>
    </form>
  )
}

export function PayDialog({
  statement,
  onClose,
  ...form
}: Omit<PayFormProps, "statement"> & { statement: CardStatement | null }) {
  const dates = statement ? statementDates(statement.cycle) : null
  return (
    <Dialog open={statement !== null} onOpenChange={(open) => (open ? null : onClose())}>
      {statement && dates ? (
        <DialogContent>
          <DialogHeader
            title={`Pagar el corte de ${cycleName(statement.cycle)}`}
            description={`${plural(statement.items.length, "cargo", "cargos")} del ${formatDayMonth(dates.first)} al ${formatDayMonth(
              dates.cutoff
            )}, ${formatSoles(statement.total)} en total.`}
          />
          <DialogBody>
            <PayForm statement={statement} onClose={onClose} {...form} />
          </DialogBody>
        </DialogContent>
      ) : null}
    </Dialog>
  )
}
