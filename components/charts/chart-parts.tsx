import * as React from "react"

import { formatSoles } from "@/lib/format"
import { cn } from "@/lib/utils"

export type Series = {
  key: string
  name: string
  /** Clase de fondo, por ejemplo "bg-data-income". */
  swatch: string
}

export type Reading = { series: Series; value: number }

export function Legend({ series, line = false }: { series: Series[]; line?: boolean }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-[0.9375rem] text-ink-soft">
      {series.map(({ key, name, swatch }) => (
        <li key={key} className="flex items-center gap-2">
          <span aria-hidden className={cn("shrink-0", line ? "h-0.5 w-4" : "size-2.5 rounded-[3px]", swatch)} />
          {name}
        </li>
      ))}
    </ul>
  )
}

const WIDTH = 188

/**
 * Lectura junto a la columna señalada. Se coloca al lado donde haya más espacio y nunca
 * se sale del gráfico. Todo lo que dice está también en la tabla.
 */
export function ChartTooltip({
  title,
  readings,
  note,
  left,
  right,
  bounds,
}: {
  title: string
  readings: Reading[]
  note?: string
  /** Bordes de la columna y ancho del gráfico, en píxeles. */
  left: number
  right: number
  bounds: number
}) {
  const width = Math.min(WIDTH, bounds)
  const before = left - 8 - width
  const after = right + 8
  const position = left > bounds - right ? before : after

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute top-0 z-10 rounded-control border border-line bg-panel px-3 py-2.5 text-[0.9375rem] shadow-lg shadow-beam/15"
      style={{ width, left: Math.min(Math.max(position, 0), bounds - width) }}
    >
      <p className="font-semibold leading-tight text-ink-soft">{title}</p>
      <ul className="mt-1.5 space-y-1.5">
        {readings.map(({ series, value }) => (
          <li key={series.key} className="leading-tight">
            <span className="block font-extrabold tabular-nums">{formatSoles(value)}</span>
            <span className="flex items-center gap-1.5 text-sm text-ink-soft">
              <span className={cn("h-0.5 w-3 shrink-0", series.swatch)} />
              {series.name}
            </span>
          </li>
        ))}
      </ul>
      {note ? <p className="mt-1.5 text-sm font-semibold">{note}</p> : null}
    </div>
  )
}

/** Los mismos datos del gráfico, como texto. */
export function ChartTable({
  caption,
  head,
  rows,
}: {
  caption: string
  head: string[]
  rows: { key: string; cells: string[] }[]
}) {
  return (
    <details className="group mt-4 border-t border-line pt-1">
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-link underline underline-offset-4">
        <span className="group-open:hidden">Ver los datos en una tabla</span>
        <span className="hidden group-open:inline">Ocultar la tabla</span>
      </summary>
      <div
        tabIndex={0}
        role="region"
        aria-label={caption}
        className="max-h-80 overflow-auto rounded-control border border-line"
      >
        <table className="w-full border-separate border-spacing-0 text-[0.9375rem]">
          <caption className="sr-only">{caption}</caption>
          <thead className="sticky top-0 bg-sunken text-ink-soft">
            <tr>
              {head.map((name, index) => (
                <th
                  key={name}
                  scope="col"
                  className={cn("border-b px-3 py-2.5 font-semibold", index === 0 ? "text-left" : "text-right")}
                >
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="[&_tr:last-child>*]:border-b-0">
            {rows.map(({ key, cells }) => (
              <tr key={key}>
                {cells.map((cell, index) =>
                  index === 0 ? (
                    <th key={index} scope="row" className="border-b px-3 py-2.5 text-left font-semibold">
                      {cell}
                    </th>
                  ) : (
                    <td key={index} className="whitespace-nowrap border-b px-3 py-2.5 text-right tabular-nums">
                      {cell}
                    </td>
                  )
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
