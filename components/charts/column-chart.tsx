"use client"

import * as React from "react"
import { MoveHorizontal } from "lucide-react"

import { formatTicks, niceTicks } from "@/lib/escala"
import { formatSoles } from "@/lib/format"
import { cn } from "@/lib/utils"
import { ChartTooltip, Legend, type Series } from "@/components/charts/chart-parts"

export type Column = {
  key: string
  /** Nombre completo, para la lectura y los lectores de pantalla. */
  label: string
  tick: string
  /** Segunda línea del eje, por ejemplo el año cuando cambia. */
  subtick?: string
  /** Barras lado a lado; cada una puede apilar varias series. */
  bars: { series: string; value: number }[][]
  note?: string
}

const HEIGHT = 208

/**
 * Columnas en HTML: se adaptan al ancho disponible y, si no caben, el gráfico se desplaza
 * dentro de su tarjeta mostrando primero lo más reciente. Con el teclado se recorre con
 * las flechas, y tocar una columna muestra sus montos.
 */
export function ColumnChart({
  label,
  series,
  columns,
  slotWidth = 44,
  selected,
  onSelect,
}: {
  label: string
  series: Series[]
  columns: Column[]
  /** Ancho mínimo de cada columna, en píxeles. */
  slotWidth?: number
  selected?: string
  onSelect?: (key: string) => void
}) {
  const wrapRef = React.useRef<HTMLDivElement>(null)
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const slotRefs = React.useRef<(HTMLElement | null)[]>([])
  const [active, setActive] = React.useState<{ index: number; left: number; right: number; bounds: number } | null>(null)
  const [focusIndex, setFocusIndex] = React.useState(columns.length - 1)
  const [scrolls, setScrolls] = React.useState(false)

  const byKey = new Map(series.map((entry) => [entry.key, entry]))
  const barTotal = (bar: Column["bars"][number]) => bar.reduce((sum, part) => sum + part.value, 0)
  const ticks = niceTicks(0, Math.max(...columns.flatMap((column) => column.bars.map(barTotal)), 0))
  const top = ticks[ticks.length - 1]
  const tickLabels = formatTicks(ticks)

  const firstKey = columns[0]?.key
  React.useEffect(() => {
    const scroller = scrollRef.current
    if (scroller) scroller.scrollLeft = scroller.scrollWidth
    setFocusIndex(columns.length - 1)
    setActive(null)
  }, [columns.length, firstKey])

  React.useEffect(() => {
    const scroller = scrollRef.current
    if (!scroller) return
    const observer = new ResizeObserver(() => setScrolls(scroller.scrollWidth > scroller.clientWidth + 1))
    observer.observe(scroller)
    if (scroller.firstElementChild) observer.observe(scroller.firstElementChild)
    return () => observer.disconnect()
  }, [])

  const show = (index: number) => {
    const wrap = wrapRef.current?.getBoundingClientRect()
    const slot = slotRefs.current[index]?.getBoundingClientRect()
    if (!wrap || !slot) return
    setActive({ index, left: slot.left - wrap.left, right: slot.right - wrap.left, bounds: wrap.width })
  }

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const target = {
      ArrowLeft: focusIndex - 1,
      ArrowRight: focusIndex + 1,
      Home: 0,
      End: columns.length - 1,
    }[event.key]
    if (target === undefined) return
    event.preventDefault()
    const next = Math.min(Math.max(target, 0), columns.length - 1)
    setFocusIndex(next)
    slotRefs.current[next]?.focus()
  }

  const readings = (column: Column) =>
    column.bars.flat().flatMap((part) => {
      const entry = byKey.get(part.series)
      return entry && part.value !== 0 ? [{ series: entry, value: part.value }] : []
    })

  const activeColumn = active ? columns[active.index] : undefined
  const Slot = onSelect ? "button" : "div"

  return (
    <div>
      {series.length > 1 ? <Legend series={series} /> : null}
      <div ref={wrapRef} className={cn("relative flex", series.length > 1 && "mt-4")} onPointerLeave={() => setActive(null)}>
        <div aria-hidden className="relative w-11 shrink-0 text-sm tabular-nums text-ink-soft" style={{ height: HEIGHT }}>
          {ticks.map((tick, index) => (
            <span
              key={tick}
              className="absolute right-2.5 translate-y-1/2 leading-none"
              style={{ bottom: `${(tick / top) * 100}%` }}
            >
              {tickLabels[index]}
            </span>
          ))}
        </div>

        <div
          ref={scrollRef}
          onScroll={() => setActive(null)}
          // El aire de arriba deja ver el anillo de foco y la marca más alta.
          className="-mt-2 min-w-0 flex-1 overflow-x-auto overscroll-x-contain pt-2"
        >
          <div className="relative" style={{ minWidth: columns.length * slotWidth }}>
            <div aria-hidden className="absolute inset-x-0 top-0" style={{ height: HEIGHT }}>
              {ticks.map((tick) => (
                <span
                  key={tick}
                  className={cn("absolute inset-x-0 h-px", tick === 0 ? "bg-edge" : "bg-line")}
                  style={{ bottom: `${(tick / top) * 100}%` }}
                />
              ))}
            </div>

            <div role="group" aria-label={label} onKeyDown={handleKeyDown} className="relative flex justify-around">
              {columns.map((column, index) => (
                <Slot
                  key={column.key}
                  ref={(element: HTMLElement | null) => {
                    slotRefs.current[index] = element
                  }}
                  {...(onSelect
                    ? { type: "button" as const, "aria-pressed": selected === column.key, onClick: () => onSelect(column.key) }
                    : { role: "img" })}
                  tabIndex={index === focusIndex ? 0 : -1}
                  aria-label={`${column.label}: ${
                    readings(column)
                      .map(({ series: entry, value }) => `${entry.name} ${formatSoles(value)}`)
                      .join(", ") || "sin movimientos"
                  }${column.note ? `. ${column.note}` : ""}`}
                  onPointerEnter={() => show(index)}
                  onPointerDown={() => show(index)}
                  onFocus={() => {
                    setFocusIndex(index)
                    show(index)
                  }}
                  onBlur={() => setActive(null)}
                  className={cn(
                    "group/slot flex max-w-24 flex-1 flex-col rounded-[6px] -outline-offset-2",
                    selected === column.key && "bg-ink/8"
                  )}
                  style={{ minWidth: slotWidth }}
                >
                  <span className="flex w-full items-end justify-center gap-0.5 px-1" style={{ height: HEIGHT }}>
                    {column.bars.map((bar, barIndex) => (
                      <span
                        key={barIndex}
                        className="flex h-full min-w-0 max-w-6 flex-1 flex-col justify-end gap-0.5 transition-opacity duration-150 group-hover/slot:opacity-80"
                      >
                        {/* La primera serie va pegada a la base; la última, arriba. */}
                        {bar
                          .filter((part) => part.value > 0)
                          .reverse()
                          .map((part, partIndex) => (
                            <span
                              key={part.series}
                              className={cn(
                                "block min-h-0.5 w-full shrink-0 forced-colors:border forced-colors:border-[CanvasText]",
                                partIndex === 0 && "rounded-t-[4px]",
                                byKey.get(part.series)?.swatch
                              )}
                              style={{ height: `calc(${(part.value / top) * 100}% - ${partIndex === 0 ? 0 : 2}px)` }}
                            />
                          ))}
                      </span>
                    ))}
                  </span>
                  <span
                    aria-hidden
                    className={cn(
                      "block w-full pb-1 pt-2 text-center text-sm leading-tight",
                      selected === column.key ? "font-bold text-ink" : "text-ink-soft"
                    )}
                  >
                    {column.tick}
                    <span className="block min-h-[1.25em]">{column.subtick}</span>
                  </span>
                </Slot>
              ))}
            </div>
          </div>
        </div>

        {active && activeColumn ? (
          <ChartTooltip
            title={activeColumn.label}
            readings={readings(activeColumn)}
            note={activeColumn.note ?? (readings(activeColumn).length === 0 ? "Sin movimientos" : undefined)}
            left={active.left}
            right={active.right}
            bounds={active.bounds}
          />
        ) : null}
      </div>
      {scrolls ? (
        <p className="mt-2 flex items-center gap-2 text-[0.9375rem] text-ink-soft">
          <MoveHorizontal aria-hidden className="size-4 shrink-0" />
          Desliza el gráfico para ver los anteriores.
        </p>
      ) : null}
    </div>
  )
}
