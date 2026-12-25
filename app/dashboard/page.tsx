"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { SearchX } from "lucide-react"

import { formatSoles, plural } from "@/lib/format"
import {
  byNewest,
  KINDS,
  sumMontos,
  totalsByType,
  type Kind,
  type Movement,
} from "@/lib/movimientos"
import {
  availablePeriods,
  describePeriod,
  EMPTY_PERIOD,
  filterByPeriod,
  isPeriodSet,
  type Period,
} from "@/lib/periodo"
import { paidFromSavings } from "@/lib/tarjeta"
import { buildTrend } from "@/lib/tendencia"
import { useRecords } from "@/lib/use-records"
import { cn } from "@/lib/utils"
import { AppShell } from "@/components/app-shell"
import { BudgetCard } from "@/components/dashboard/budget-card"
import { MovementTable } from "@/components/dashboard/movement-table"
import { PeriodFilter } from "@/components/dashboard/period-filter"
import { TrendCharts } from "@/components/dashboard/trend-charts"
import { TypeBreakdown } from "@/components/dashboard/type-breakdown"
import { StatementChart } from "@/components/tarjeta/statement-chart"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, Swatch } from "@/components/ui/card"
import { Dialog, DialogBody, DialogContent, DialogHeader } from "@/components/ui/dialog"
import { Segmented } from "@/components/ui/segmented"
import { PageSign, SignFigure, SignFigures } from "@/components/ui/sign"
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states"

type View = Extract<Kind, "ingreso" | "gasto">

const VIEWS: View[] = ["ingreso", "gasto"]
const RECENT = 5

export default function DashboardPage() {
  const { records, state, now, load, statements } = useRecords()
  const [period, setPeriod] = useState<Period>(EMPTY_PERIOD)
  const [tipo, setTipo] = useState("")
  const [view, setView] = useState<View>("ingreso")
  const [showingAll, setShowingAll] = useState<View | null>(null)

  const payments = useMemo(() => records.pagos.filter(({ descontado }) => descontado), [records.pagos])

  const { months, years } = useMemo(
    () => availablePeriods([...records.ingreso, ...records.gasto, ...payments]),
    [records, payments]
  )

  const filtered = useMemo(() => {
    const today = now ?? new Date()
    const gastosVisibles = tipo ? records.gasto.filter((item) => item.tipo === tipo) : records.gasto
    return {
      ingreso: byNewest(filterByPeriod(records.ingreso, period, today)),
      gasto: byNewest(filterByPeriod(gastosVisibles, period, today)),
      // Un pago de tarjeta no tiene tipo de gasto.
      pagos: tipo ? [] : filterByPeriod(payments, period, today),
      trend: buildTrend(
        { ingresos: records.ingreso, gastos: records.gasto, pagos: payments },
        period,
        today,
        gastosVisibles
      ),
    }
  }, [records, payments, period, tipo, now])

  const loading = state === "loading"
  const income = sumMontos(filtered.ingreso)
  const spent = sumMontos(filtered.gasto)
  const paid = paidFromSavings(filtered.pagos)
  const hasCard = records.tarjeta.length > 0
  const hasRecords = records.ingreso.length + records.gasto.length + payments.length > 0
  const hasResults = filtered.ingreso.length + filtered.gasto.length + filtered.pagos.length > 0
  const isFiltered = isPeriodSet(period) || tipo !== ""
  const figure = (value: number) => (state === "failed" ? "—" : formatSoles(value))

  const cardChart =
    !loading && hasCard ? (
      <Card aria-labelledby="titulo-tarjeta">
        <CardHeader className="flex-wrap">
          <div>
            <CardTitle id="titulo-tarjeta">Tarjeta de crédito por corte</CardTitle>
            <p className="mt-0.5 text-[0.9375rem] text-ink-soft">{isFiltered ? "Todos los meses, sin los filtros de arriba." : "Todos los meses."}</p>
          </div>
          <Link
            href="/tarjeta"
            className="inline-flex min-h-11 items-center font-semibold text-link underline underline-offset-4"
          >
            Ver y pagar
          </Link>
        </CardHeader>
        <CardContent>
          <StatementChart statements={statements} />
        </CardContent>
      </Card>
    ) : null

  const clearFilters = () => {
    setPeriod(EMPTY_PERIOD)
    setTipo("")
  }

  return (
    <AppShell
      title="Dashboard"
      sign={
        <PageSign
          title="Ingresos y gastos"
          lead={
            <p role="status">
              {describePeriod(period, new Date())}
              {tipo ? <span className="sr-only">. Solo gastos de {tipo}</span> : null}
            </p>
          }
        >
          <SignFigures>
            <SignFigure hero name="Balance" value={figure(income - spent - paid)} loading={loading} />
            <SignFigure name="Total ingresos" value={figure(income)} loading={loading} />
            <SignFigure
              name="Total gastos"
              detail={tipo ? `Solo ${tipo}` : undefined}
              value={figure(spent)}
              loading={loading}
            />
            {paid > 0 ? <SignFigure name="Pagos de tarjeta" value={figure(paid)} loading={loading} /> : null}
          </SignFigures>
        </PageSign>
      }
    >
      {state === "failed" ? (
        <ErrorState
          title="No pudimos cargar tu dashboard"
          body="Tus datos siguen guardados. Revisa tu conexión y vuelve a intentarlo."
          onRetry={load}
        />
      ) : !loading && !hasRecords ? (
        <div className="space-y-5 lg:space-y-6">
          <Card className="pt-5">
            <EmptyState
              icon={KINDS.gasto.icon}
              title="Aún no hay nada que comparar"
              body="Registra tus ingresos y gastos desde el inicio. Aquí los verás por tipo y por período."
              action={
                <Button asChild>
                  <Link href="/inicio">Ir a registrar</Link>
                </Button>
              }
            />
          </Card>
          {cardChart}
        </div>
      ) : (
        <div className="space-y-5 lg:space-y-6">
          <PeriodFilter
            period={period}
            onPeriodChange={setPeriod}
            tipo={tipo}
            onTipoChange={setTipo}
            months={months}
            years={years}
            canClear={isFiltered}
            onClear={clearFilters}
          />

          {!loading && !hasResults ? (
            <>
              <Card className="pt-5">
                <EmptyState
                  icon={SearchX}
                  title="No hay movimientos con estos filtros"
                  body="Prueba con otro período o quita el tipo de gasto."
                  action={
                    <Button variant="outline" onClick={clearFilters}>
                      Limpiar filtros
                    </Button>
                  }
                />
              </Card>
              {cardChart}
            </>
          ) : (
            <>
              <BudgetCard income={income} spent={spent + paid} tipo={tipo} loading={loading} />

              {/* Un solo día o mes no forma una tendencia. */}
              {!loading && filtered.trend.length > 1 ? <TrendCharts trend={filtered.trend} tipo={tipo} /> : null}

              {cardChart}

              <Segmented
                label="Movimientos a mostrar"
                value={view}
                onChange={setView}
                options={VIEWS.map((kind) => ({
                  value: kind,
                  label: KINDS[kind].short,
                  count: loading ? undefined : filtered[kind].length,
                }))}
                className="lg:hidden"
              />

              <div className="grid items-start gap-6 lg:grid-cols-2">
                {VIEWS.map((kind) => (
                  <TypeCard
                    key={kind}
                    kind={kind}
                    items={filtered[kind]}
                    loading={loading}
                    showEmptyTypes={kind === "ingreso" || tipo === ""}
                    onShowAll={() => setShowingAll(kind)}
                    className={cn(view !== kind && "max-lg:hidden")}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      <Dialog open={showingAll !== null} onOpenChange={(open) => (open ? null : setShowingAll(null))}>
        {showingAll ? (
          <DialogContent className="max-w-3xl sm:max-h-[calc(100dvh-5rem)]">
            <DialogHeader
              title={KINDS[showingAll].allTitle}
              description={`${describePeriod(period, new Date())}: ${plural(
                filtered[showingAll].length,
                "registro",
                "registros"
              )}, ${formatSoles(sumMontos(filtered[showingAll]))}`}
            />
            {/* Sin controles dentro, necesita foco propio para desplazarse con el teclado. */}
            <DialogBody
              tabIndex={0}
              role="region"
              aria-label="Lista de registros"
              className="rounded-b-[8px] -outline-offset-4"
            >
              <MovementTable
                caption={KINDS[showingAll].allTitle}
                items={filtered[showingAll]}
                stickyHeader
              />
            </DialogBody>
          </DialogContent>
        ) : null}
      </Dialog>
    </AppShell>
  )
}

function TypeCard({
  kind,
  items,
  loading,
  showEmptyTypes,
  onShowAll,
  className,
}: {
  kind: View
  items: Movement[]
  loading: boolean
  showEmptyTypes: boolean
  onShowAll: () => void
  className?: string
}) {
  const { title, swatch, tipos } = KINDS[kind]
  const entries = totalsByType(items)
  const used = new Set(entries.map((entry) => entry.tipo))
  const headingId = `titulo-tipo-${kind}`

  return (
    <Card aria-labelledby={headingId} className={className}>
      <CardHeader>
        <CardTitle id={headingId} className="flex items-center gap-2">
          <Swatch className={swatch} />
          {title} por tipo
        </CardTitle>
      </CardHeader>
      {loading ? (
        <ListSkeleton label={`Cargando: ${title} por tipo`} />
      ) : items.length === 0 ? (
        <CardContent>
          <p className="text-ink-soft">No hay {title.toLowerCase()} con estos filtros.</p>
        </CardContent>
      ) : (
        <>
          <CardContent>
            <TypeBreakdown
              entries={entries}
              emptyTypes={showEmptyTypes ? tipos.filter((option) => !used.has(option)) : []}
              barClass={swatch}
            />
          </CardContent>
          <MovementTable
            caption={`Últimos registros: ${title.toLowerCase()}`}
            items={items.slice(0, RECENT)}
          />
          {items.length > RECENT ? (
            <div className="border-t border-line p-2">
              <Button variant="ghost" size="sm" onClick={onShowAll} className="w-full text-ink">
                Ver todos ({items.length})<span className="sr-only">: {title}</span>
              </Button>
            </div>
          ) : null}
        </>
      )}
    </Card>
  )
}
