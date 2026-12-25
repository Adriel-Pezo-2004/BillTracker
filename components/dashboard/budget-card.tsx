import { TriangleAlert } from "lucide-react"

import { formatPercent, formatSoles } from "@/lib/format"
import { cn } from "@/lib/utils"
import { Card, CardTitle } from "@/components/ui/card"
import { Bone } from "@/components/ui/states"

/**
 * El presupuesto son los ingresos del período: la app no guarda límites. Muestra
 * qué parte ya se gastó, con los pagos de tarjeta incluidos, y cuánto queda.
 */
export function BudgetCard({
  income,
  spent,
  tipo,
  loading,
}: {
  income: number
  spent: number
  /** Tipo de gasto elegido en el filtro, si hay uno. */
  tipo: string
  loading: boolean
}) {
  const left = income - spent
  const isOver = left < 0

  return (
    <Card aria-labelledby="titulo-presupuesto" className="p-5 sm:p-6">
      <CardTitle id="titulo-presupuesto">Presupuesto del período</CardTitle>
      <p className="mt-0.5 text-pretty text-[0.9375rem] text-ink-soft">
        {tipo
          ? `Tus ingresos del período, menos lo que gastaste en ${tipo}.`
          : "Tus ingresos del período, menos tus gastos y los pagos de tu tarjeta."}
      </p>
      {loading ? (
        <div role="status" className="mt-5 space-y-3">
          <span className="sr-only">Cargando tu presupuesto</span>
          <Bone className="h-6 w-2/3 sm:w-1/3" />
          <Bone className="h-3 w-full" />
        </div>
      ) : income <= 0 ? (
        <p className="mt-4 font-semibold">No hay ingresos en este período para comparar con tus gastos.</p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <p>
              <span className="text-2xl font-extrabold">{formatPercent(spent / income)}</span>{" "}
              {tipo ? `de tus ingresos se fue en ${tipo}` : "de tus ingresos ya se gastó"}
            </p>
            <p className={cn("flex items-center gap-2 font-bold", isOver && "text-alert")}>
              {isOver ? <TriangleAlert aria-hidden className="size-5 shrink-0" /> : null}
              {isOver ? `Te pasaste por ${formatSoles(-left)}` : `Quedan ${formatSoles(left)}`}
            </p>
          </div>
          <div aria-hidden className="mt-3 h-3 overflow-hidden rounded-full bg-line">
            <span
              className={cn("block h-full rounded-r-[4px]", spent > 0 && "min-w-1", isOver ? "bg-alert" : "bg-data-expense")}
              style={{ width: `${Math.min(Math.max(spent / income, 0), 1) * 100}%` }}
            />
          </div>
        </>
      )}
    </Card>
  )
}
