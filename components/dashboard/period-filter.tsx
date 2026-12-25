import { X } from "lucide-react"

import { TIPOS_GASTO } from "@/lib/movimientos"
import { PERIOD_TYPES, type Period } from "@/lib/periodo"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field, RadioStrip, SelectField } from "@/components/ui/field"

/** Una sola fila de filtros que gobierna todo lo que hay debajo. */
export function PeriodFilter({
  period,
  onPeriodChange,
  tipo,
  onTipoChange,
  months,
  years,
  canClear,
  onClear,
}: {
  period: Period
  onPeriodChange: (period: Period) => void
  tipo: string
  onTipoChange: (tipo: string) => void
  months: { value: string; label: string }[]
  years: string[]
  canClear: boolean
  onClear: () => void
}) {
  const update = (change: Partial<Period>) => onPeriodChange({ ...period, ...change })

  return (
    <Card aria-label="Filtros" className="grid items-end gap-5 p-5 sm:grid-cols-2 sm:p-6 lg:flex lg:flex-wrap">
      <RadioStrip
        legend="Ver por"
        name="periodo"
        value={period.type}
        options={PERIOD_TYPES}
        onChange={(type) => update({ type })}
        className="min-w-0 sm:col-span-2 lg:w-[21rem] lg:shrink-0"
      />

      {period.type === "dia" ? (
        <Field
          label="Día"
          name="dia"
          type="date"
          value={period.day}
          onChange={(event) => update({ day: event.target.value })}
          className="min-w-0 flex-1"
        />
      ) : null}
      {period.type === "mes" ? (
        <SelectField
          label="Mes, del 11 al 10"
          name="mes"
          value={period.month}
          onChange={(month) => update({ month })}
          options={[{ value: "", label: "Todos" }, ...months]}
          className="min-w-0 flex-1"
        />
      ) : null}
      {period.type === "año" ? (
        <SelectField
          label="Año"
          name="anio"
          value={period.year}
          onChange={(year) => update({ year })}
          options={[{ value: "", label: "Todos" }, ...years.map((year) => ({ value: year, label: year }))]}
          className="min-w-0 flex-1"
        />
      ) : null}
      {period.type === "rango" ? (
        <div className="grid min-w-0 flex-1 gap-5 sm:col-span-2 sm:grid-cols-2 lg:min-w-[22rem] lg:gap-3">
          <Field
            label="Desde"
            name="desde"
            type="date"
            value={period.start}
            max={period.end || undefined}
            onChange={(event) => update({ start: event.target.value })}
            className="min-w-0"
          />
          <Field
            label="Hasta"
            name="hasta"
            type="date"
            value={period.end}
            min={period.start || undefined}
            onChange={(event) => update({ end: event.target.value })}
            className="min-w-0"
          />
        </div>
      ) : null}

      <SelectField
        label="Tipo de gasto"
        name="tipo-gasto"
        value={tipo}
        onChange={onTipoChange}
        options={[{ value: "", label: "Todos" }, ...TIPOS_GASTO.map((option) => ({ value: option, label: option }))]}
        className="min-w-0 lg:w-40 lg:shrink-0"
      />

      {canClear ? (
        <Button variant="ghost" onClick={onClear} className="px-3 sm:justify-self-start">
          <X aria-hidden />
          Limpiar
          <span className="sr-only"> filtros</span>
        </Button>
      ) : null}
    </Card>
  )
}
