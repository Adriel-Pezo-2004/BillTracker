import { cycleName } from "@/lib/ciclo"
import { formatSoles } from "@/lib/format"
import { isDebt, statementDates } from "@/lib/tarjeta"
import type { CardStatement } from "@/lib/use-records"
import { ChartTable, type Series } from "@/components/charts/chart-parts"
import { ColumnChart, type Column } from "@/components/charts/column-chart"
import { statusText } from "@/components/tarjeta/statement-status"
import { format } from "date-fns"
import { es } from "date-fns/locale"

const SERIES: Series[] = [
  { key: "pendiente", name: "Por pagar o acumulando", swatch: "bg-data-card" },
  { key: "anterior", name: "Pagado o anterior", swatch: "bg-data-card-soft" },
]

/** Consumo de la tarjeta, una columna por corte. */
export function StatementChart({
  statements,
  selected,
  onSelect,
}: {
  /** Del más reciente al más antiguo. */
  statements: CardStatement[]
  selected?: string
  onSelect?: (key: string) => void
}) {
  const ordered = statements.slice().reverse()
  const columns: Column[] = ordered.map((statement, index) => {
    const { cutoff } = statementDates(statement.cycle)
    return {
      key: statement.key,
      label: `Corte de ${cycleName(statement.cycle)}`,
      tick: format(cutoff, "MMM", { locale: es }),
      subtick: index === 0 || statement.cycle.month === 1 ? String(statement.cycle.year) : undefined,
      bars: [[{ series: isDebt(statement) ? "pendiente" : "anterior", value: statement.total }]],
      note: statusText(statement),
    }
  })

  return (
    <>
      <ColumnChart
        label="Consumo de la tarjeta por corte"
        series={SERIES}
        columns={columns}
        selected={selected}
        onSelect={onSelect}
      />
      <ChartTable
        caption="Consumo de la tarjeta por corte"
        head={["Corte", "Estado", "Total"]}
        rows={statements.map((statement) => ({
          key: statement.key,
          cells: [cycleName(statement.cycle), statusText(statement), formatSoles(statement.total)],
        }))}
      />
    </>
  )
}
