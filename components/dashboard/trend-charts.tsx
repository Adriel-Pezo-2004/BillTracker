import { formatSoles } from "@/lib/format"
import type { TrendBucket } from "@/lib/tendencia"
import { ChartTable, type Series } from "@/components/charts/chart-parts"
import { ColumnChart } from "@/components/charts/column-chart"
import { LineChart } from "@/components/charts/line-chart"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const INCOME: Series = { key: "ingreso", name: "Ingresos", swatch: "bg-data-income" }
const EXPENSE: Series = { key: "gasto", name: "Gastos", swatch: "bg-data-expense" }
const PAYMENT: Series = { key: "pago", name: "Pagos de tarjeta", swatch: "bg-data-card" }

/** Lo que entró contra lo que salió, y cómo fueron quedando los ahorros. */
export function TrendCharts({ trend, tipo }: { trend: TrendBucket[]; tipo: string }) {
  const hasPayments = tipo === "" && trend.some(({ pago }) => pago > 0)
  const expense = tipo ? { ...EXPENSE, name: `Gastos en ${tipo}` } : EXPENSE
  const series = [INCOME, expense, ...(hasPayments ? [PAYMENT] : [])]
  const isDaily = trend[0].key.length > 7
  const unit = isDaily ? "día" : "mes"
  const newest = trend.slice().reverse()

  return (
    <>
      <Card aria-labelledby="titulo-flujo">
        <CardHeader>
          <CardTitle id="titulo-flujo">Ingresos y gastos por {unit}</CardTitle>
        </CardHeader>
        <CardContent>
          <ColumnChart
            label={`Ingresos y gastos por ${unit}`}
            series={series}
            slotWidth={isDaily ? 32 : 48}
            columns={trend.map(({ key, label, tick, subtick, ingreso, gasto, pago }) => ({
              key,
              label,
              tick,
              subtick,
              bars: [
                [{ series: "ingreso", value: ingreso }],
                [{ series: "gasto", value: gasto }, ...(hasPayments ? [{ series: "pago", value: pago }] : [])],
              ],
            }))}
          />
          <ChartTable
            caption={`Ingresos y gastos por ${unit}`}
            head={[isDaily ? "Día" : "Mes", ...series.map(({ name }) => name)]}
            rows={newest.map(({ key, label, ingreso, gasto, pago }) => ({
              key,
              cells: [label, ...[ingreso, gasto, ...(hasPayments ? [pago] : [])].map(formatSoles)],
            }))}
          />
        </CardContent>
      </Card>

      <Card aria-labelledby="titulo-ahorros">
        <CardHeader className="block">
          <CardTitle id="titulo-ahorros">Tus ahorros por {unit}</CardTitle>
          <p className="mt-0.5 text-[0.9375rem] text-ink-soft">
            Todo lo que entró menos todo lo que salió hasta cada {unit}.
          </p>
        </CardHeader>
        <CardContent>
          <LineChart
            label={`Ahorros por ${unit}`}
            name="Ahorros"
            points={trend.map(({ key, label, tick, ahorros }) => ({ key, label, tick, value: ahorros }))}
          />
          <ChartTable
            caption={`Ahorros por ${unit}`}
            head={[isDaily ? "Día" : "Mes", "Ahorros"]}
            rows={newest.map(({ key, label, ahorros }) => ({ key, cells: [label, formatSoles(ahorros)] }))}
          />
        </CardContent>
      </Card>
    </>
  )
}
