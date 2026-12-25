"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { CreditCard, Plus } from "lucide-react"

import { formatLongDayMonth, formatSoles } from "@/lib/format"
import { KINDS, type Kind, type Movement, type MovementValues } from "@/lib/movimientos"
import { isDebt, pendingStatements, statementDates } from "@/lib/tarjeta"
import { useRecords, type CardStatement } from "@/lib/use-records"
import { cn } from "@/lib/utils"
import { AppShell } from "@/components/app-shell"
import { MovementFormDialog, type FormTarget } from "@/components/movimientos/movement-form"
import { AllMovementsDialog, MovementLedger } from "@/components/movimientos/movement-ledger"
import { PayDialog } from "@/components/tarjeta/pay-dialog"
import { PaymentCard } from "@/components/tarjeta/payment-card"
import { Button } from "@/components/ui/button"
import { Segmented } from "@/components/ui/segmented"
import { PageSign, SignFigure, SignFigures } from "@/components/ui/sign"
import { ErrorState } from "@/components/ui/states"

const ORDER: Kind[] = ["ingreso", "gasto", "tarjeta"]

export default function InicioPage() {
  const { records, state, load, statements, totals, statementFor, save, remove, pay } = useRecords()
  const [view, setView] = useState<Kind>("ingreso")
  const [form, setForm] = useState<FormTarget | null>(null)
  const [paying, setPaying] = useState<CardStatement | null>(null)
  const [showingAll, setShowingAll] = useState<Exclude<Kind, "tarjeta"> | null>(null)
  const headings = useRef<Partial<Record<Kind, HTMLHeadingElement | null>>>({})
  const router = useRouter()

  const loading = state === "loading"
  const pending = pendingStatements(statements)
  const open = statements.find(({ status }) => status === "acumulando")
  const cutoffText = open ? `Corta el ${formatLongDayMonth(statementDates(open.cycle).cutoff)}` : "Corte actual"
  const listTotals: Record<Kind, number> = { ingreso: totals.ingreso, gasto: totals.gasto, tarjeta: open?.total ?? 0 }

  const balanceBefore = ({ kind, item }: FormTarget) => {
    if (!item) return totals.balance
    if (kind === "tarjeta") {
      const statement = statementFor(item)
      if (!statement || !isDebt(statement)) return null
    }
    return totals.balance - KINDS[kind].effect * item.monto
  }

  const handleSave = async ({ kind, item }: FormTarget, values: MovementValues) => {
    const error = await save(kind, item, values)
    if (error === null) {
      setForm(null)
      setView(kind)
    }
    return error
  }

  const handleDelete = async (kind: Kind, item: Movement) => {
    const removed = await remove(kind, item)
    if (removed) headings.current[kind]?.focus()
    return removed
  }

  const figure = (value: number) => (state === "failed" ? "—" : formatSoles(value))

  return (
    <AppShell
      title="Inicio"
      sign={
        <PageSign
          title="Resumen financiero"
          lead={
            state !== "ready"
              ? "Lo que tienes, menos lo que debes."
              : pending.length > 0
                ? pending[0].status === "vencido"
                  ? `El pago de tu tarjeta venció el ${formatLongDayMonth(statementDates(pending[0].cycle).due)}.`
                  : `Paga tu tarjeta hasta el ${formatLongDayMonth(statementDates(pending[0].cycle).due)}.`
                : "Tu tarjeta está al día."
          }
        >
          <SignFigures>
            <SignFigure hero name="Balance total" value={figure(totals.balance)} loading={loading} />
            <SignFigure
              name="Saldo de ahorros"
              detail="Ingresos menos gastos y pagos de tarjeta"
              value={figure(totals.ahorros)}
              loading={loading}
            />
            <SignFigure
              name="Deuda de tarjeta"
              detail={pending.length > 0 ? "Por pagar y acumulado" : cutoffText}
              value={figure(totals.deuda === 0 ? 0 : -totals.deuda)}
              loading={loading}
            />
          </SignFigures>
        </PageSign>
      }
    >
      {state === "failed" ? (
        <ErrorState
          title="No pudimos cargar tus registros"
          body="Tus datos siguen guardados. Revisa tu conexión y vuelve a intentarlo."
          onRetry={load}
        />
      ) : (
        <>
          {pending.length > 0 ? (
            <PaymentCard statements={statements} onPay={setPaying} className="mb-5 lg:mb-6" />
          ) : null}

          <div className="grid grid-cols-2 gap-3 lg:flex">
            <Button
              onClick={() => setForm({ kind: "gasto" })}
              disabled={loading}
              className="max-lg:col-span-2"
            >
              <Plus aria-hidden />
              Nuevo gasto
            </Button>
            <Button
              variant="outline"
              onClick={() => setForm({ kind: "ingreso" })}
              disabled={loading}
              className="max-sm:px-2"
            >
              <Plus aria-hidden />
              Nuevo ingreso
            </Button>
            <Button
              variant="outline"
              onClick={() => setForm({ kind: "tarjeta" })}
              disabled={loading}
              className="max-sm:px-2"
            >
              <CreditCard aria-hidden />
              Cargo a tarjeta
            </Button>
          </div>

          <Segmented
            label="Registros a mostrar"
            value={view}
            onChange={setView}
            options={ORDER.map((kind) => ({
              value: kind,
              label: KINDS[kind].short,
              count: loading ? undefined : records[kind].length,
            }))}
            className="mt-6 lg:hidden"
          />

          <div className="mt-4 grid items-start gap-6 lg:mt-7 lg:grid-cols-3 lg:gap-5">
            {ORDER.map((kind) => (
              <MovementLedger
                key={kind}
                kind={kind}
                items={records[kind]}
                total={listTotals[kind]}
                scope={kind === "tarjeta" ? cutoffText : "Todos tus registros"}
                loading={loading}
                headingRef={(element) => {
                  headings.current[kind] = element
                }}
                onCreate={() => setForm({ kind })}
                onShowAll={() => (kind === "tarjeta" ? router.push("/tarjeta") : setShowingAll(kind))}
                isLocked={(item) => kind === "tarjeta" && statementFor(item)?.status === "pagado"}
                onEdit={(item) => setForm({ kind, item })}
                onDelete={(item) => handleDelete(kind, item)}
                className={cn(view !== kind && "max-lg:hidden")}
              />
            ))}
          </div>
        </>
      )}

      <AllMovementsDialog
        kind={showingAll}
        items={showingAll ? records[showingAll] : []}
        onClose={() => setShowingAll(null)}
        onEdit={(item) => showingAll && setForm({ kind: showingAll, item })}
        onDelete={async (item) => (showingAll ? handleDelete(showingAll, item) : false)}
      />
      <PayDialog statement={paying} savings={totals.ahorros} onPay={pay} onClose={() => setPaying(null)} />
      <MovementFormDialog
        target={form}
        balanceBefore={form ? balanceBefore(form) : null}
        onClose={() => setForm(null)}
        onSave={handleSave}
      />
    </AppShell>
  )
}
