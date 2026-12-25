"use client"

import * as React from "react"

import { formatTicks, lineTicks } from "@/lib/escala"
import { formatSoles } from "@/lib/format"
import { ChartTooltip } from "@/components/charts/chart-parts"

export type Point = { key: string; label: string; tick: string; value: number }

const HEIGHT = 208
const EDGE = { right: 14, top: 8, bottom: 30 }

/** Una serie en el tiempo. Al pasar el cursor, el dedo o las flechas se lee cada punto. */
export function LineChart({ label, name, points }: { label: string; name: string; points: Point[] }) {
  const wrapRef = React.useRef<HTMLDivElement>(null)
  const [width, setWidth] = React.useState(0)
  const [active, setActive] = React.useState<number | null>(null)

  React.useEffect(() => {
    const element = wrapRef.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const values = points.map((point) => point.value)
  const ticks = lineTicks(Math.min(...values), Math.max(...values))
  const tickLabels = formatTicks(ticks)
  const startsAtZero = ticks.includes(0)
  const PAD = { ...EDGE, left: Math.max(...tickLabels.map((text) => text.length)) * 8 + 14 }
  const [low, high] = [ticks[0], ticks[ticks.length - 1]]

  const plotWidth = Math.max(width - PAD.left - PAD.right, 0)
  const x = (index: number) => PAD.left + (points.length > 1 ? (index / (points.length - 1)) * plotWidth : plotWidth / 2)
  const y = (value: number) => PAD.top + ((high - value) / (high - low)) * HEIGHT
  const line = points.map((point, index) => `${index === 0 ? "M" : "L"}${x(index)},${y(point.value)}`).join("")

  // Solo los rótulos que caben, contando desde el último.
  const every = Math.max(Math.ceil(points.length / Math.max(Math.floor(plotWidth / 48), 1)), 1)
  const last = points.length - 1
  const current = active ?? last

  const nearest = (event: React.PointerEvent) => {
    const left = event.currentTarget.getBoundingClientRect().left
    const ratio = plotWidth > 0 ? (event.clientX - left - PAD.left) / plotWidth : 0
    setActive(Math.min(Math.max(Math.round(ratio * last), 0), last))
  }

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const target = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: last }[event.key]
    if (target === undefined) return
    event.preventDefault()
    setActive(Math.min(Math.max(target, 0), last))
  }

  return (
    <div
      ref={wrapRef}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={last}
      aria-valuenow={current}
      aria-valuetext={`${points[current].label}: ${formatSoles(points[current].value)}`}
      onKeyDown={handleKeyDown}
      onPointerMove={nearest}
      onPointerDown={nearest}
      onPointerLeave={() => setActive(null)}
      onFocus={() => setActive((index) => index ?? last)}
      onBlur={() => setActive(null)}
      className="relative touch-pan-y rounded-[6px]"
      style={{ height: PAD.top + HEIGHT + PAD.bottom }}
    >
      {width > 0 ? (
        <svg aria-hidden width={width} height={PAD.top + HEIGHT + PAD.bottom} className="block">
          {ticks.map((tick, index) => (
            <g key={tick}>
              <line
                x1={PAD.left}
                x2={width}
                y1={y(tick)}
                y2={y(tick)}
                className={tick === 0 ? "stroke-edge" : "stroke-line"}
                strokeWidth={1}
                shapeRendering="crispEdges"
              />
              <text x={PAD.left - 10} y={y(tick)} dy="0.35em" textAnchor="end" className="fill-ink-soft text-sm tabular-nums">
                {tickLabels[index]}
              </text>
            </g>
          ))}
          {points.map((point, index) =>
            (last - index) % every === 0 ? (
              <text
                key={point.key}
                x={x(index)}
                y={PAD.top + HEIGHT + 22}
                textAnchor={index === last && points.length > 1 ? "end" : "middle"}
                dx={index === last && points.length > 1 ? PAD.right : 0}
                className="fill-ink-soft text-sm"
              >
                {point.tick}
              </text>
            ) : null
          )}
          {startsAtZero ? (
            <path d={`${line}L${x(last)},${y(0)}L${x(0)},${y(0)}Z`} className="fill-link/10" />
          ) : null}
          <path d={line} fill="none" className="stroke-link" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {active !== null ? (
            <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={PAD.top + HEIGHT} className="stroke-edge" strokeWidth={1} />
          ) : null}
          <circle cx={x(current)} cy={y(points[current].value)} r={5} className="fill-link stroke-panel" strokeWidth={2} />
        </svg>
      ) : null}
      {active !== null && width > 0 ? (
        <ChartTooltip
          title={points[active].label}
          readings={[{ series: { key: "valor", name, swatch: "bg-link" }, value: points[active].value }]}
          left={x(active) - 6}
          right={x(active) + 6}
          bounds={width}
        />
      ) : null}
    </div>
  )
}
