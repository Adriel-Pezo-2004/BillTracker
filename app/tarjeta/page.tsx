"use client"

import { useState } from "react"
import { Plus } from "lucide-react"

import { formatLongDayMonth, formatSoles, plural } from "@/lib/format"
import { isDebt, pendingStatements, roundCents, statementDates } from "@/lib/tarjeta"
import { useRecords, type CardStatement } from "@/lib/use-records"
import { AppShell } from "@/components/app-shell"
import { MovementFormDialog, type FormTarget } from "@/components/movimientos/movement-form"
import { PayDialog } from "@/components/tarjeta/pay-dialog"
import { PaymentCard } from "@/components/tarjeta/payment-card"
import { StatementChart } from "@/components/tarjeta/statement-chart"
import { focusStatement, StatementList } from "@/components/tarjeta/statement-list"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { PageSign, SignFigure, SignFigures } from "@/components/ui/sign"
import { ErrorState, ListSkeleton } from "@/components/ui/states"

export default function TarjetaPage() {
  const { state, load, statements, totals, statementFor, save, remove, pay, undoPayment } = useRecords()
  const [form, setForm] = useState<FormTarget | null>(null)
  const [paying, setPaying] = useState<CardStatement | null>(null)
  const [openKey, setOpenKey] = useState<string | null>(null)

  const loading = state === "loading"
  const open = statements.find(({ status }) => status === "acumulando")
  const due = roundCents(pendingStatements(statements).reduce((sum, { total }) => sum + total, 0))
  const figure = (value: number) => (state === "failed" ? "—" : formatSoles(value))

  const balanceBefore = ({ item }: FormTarget) => {
    if (!item) return totals.balance
    const statement = statementFor(item)
    return statement && isDebt(statement) ? totals.balance + item.monto : null
  }

  return (
    <AppShell
      title="Tarjeta"
      sign={
        <PageSign
          title="Tarjeta de crédito"
          lead="Corta el 11 de cada mes y se paga hasta el 5 del mes siguiente."
        >
          <SignFigures>
            <SignFigure hero name="Por pagar" value={figure(due)} loading={loading} />
            <SignFigure
              name="Acumulado"
              detail={open ? `Corta el ${formatLongDayMonth(statementDates(open.cycle).cutoff)}` : undefined}
              value={figure(open?.total ?? 0)}
              loading={loading}
            />
            <SignFigure name="Saldo de ahorros" value={figure(totals.ahorros)} loading={loading} />
          </SignFigures>
        </PageSign>
      }
    >
      {state === "failed" ? (
        <ErrorState
          title="No pudimos cargar tu tarjeta"
          body="Tus datos siguen guardados. Revisa tu conexión y vuelve a intentarlo."
          onRetry={load}
        />
      ) : (
        <div className="space-y-5 lg:space-y-6">
          {loading ? null : <PaymentCard statements={statements} onPay={setPaying} />}

          <Button
            variant="outline"
            onClick={() => setForm({ kind: "tarjeta" })}
            disabled={loading}
            className="w-full sm:w-auto"
          >
            <Plus aria-hidden />
            Nuevo cargo
          </Button>

          {!loading && statements.length > 1 ? (
            <Card aria-labelledby="titulo-consumo">
              <CardHeader className="block">
                <CardTitle id="titulo-consumo">Consumo por corte</CardTitle>
                <p className="mt-0.5 text-[0.9375rem] text-ink-soft">Toca un mes para ver sus cargos.</p>
              </CardHeader>
              <CardContent>
                <StatementChart
                  statements={statements}
                  selected={openKey ?? undefined}
                  onSelect={(key) => {
                    setOpenKey(key)
                    // Espera a que el corte se abra para medir dónde quedó.
                    window.requestAnimationFrame(() => focusStatement(key))
                  }}
                />
              </CardContent>
            </Card>
          ) : null}

          <Card aria-labelledby="titulo-cortes">
            <CardHeader>
              <CardTitle id="titulo-cortes">Todos los meses</CardTitle>
              {loading ? null : (
                <span className="text-[0.9375rem] text-ink-soft">{plural(statements.length, "corte", "cortes")}</span>
              )}
            </CardHeader>
            {loading ? (
              <ListSkeleton label="Cargando los cortes de tu tarjeta" />
            ) : (
              <StatementList
                statements={statements}
                openKey={openKey}
                onToggle={setOpenKey}
                onPay={setPaying}
                onUndo={undoPayment}
                onEdit={(item) => setForm({ kind: "tarjeta", item })}
                onDelete={(item) => remove("tarjeta", item)}
              />
            )}
          </Card>
        </div>
      )}

      <PayDialog statement={paying} savings={totals.ahorros} onPay={pay} onClose={() => setPaying(null)} />
      <MovementFormDialog
        target={form}
        balanceBefore={form ? balanceBefore(form) : null}
        onClose={() => setForm(null)}
        onSave={async ({ kind, item }, values) => {
          const error = await save(kind, item, values)
          if (error === null) setForm(null)
          return error
        }}
      />
    </AppShell>
  )
}
