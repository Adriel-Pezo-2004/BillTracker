import { formatPercent, formatSoles } from "@/lib/format"
import { cn } from "@/lib/utils"

/**
 * Barras horizontales por tipo, de mayor a menor. Es una lista: cada barra lleva
 * su nombre y su monto como texto, así que no depende del color ni del cursor.
 */
export function TypeBreakdown({
  entries,
  emptyTypes,
  barClass,
}: {
  entries: { tipo: string; monto: number }[]
  /** Tipos conocidos sin movimientos en el período. */
  emptyTypes: string[]
  barClass: string
}) {
  const largest = Math.max(...entries.map((entry) => entry.monto), 0)
  const total = entries.reduce((sum, entry) => sum + entry.monto, 0)

  return (
    <>
      <ul className="space-y-3.5">
        {entries.map(({ tipo, monto }) => (
          <li key={tipo}>
            <div className="flex items-baseline gap-3 leading-tight">
              <span className="min-w-0 font-semibold [overflow-wrap:anywhere]">{tipo}</span>
              {entries.length > 1 ? (
                <span className="text-[0.9375rem] tabular-nums text-ink-soft">
                  {formatPercent(monto / total)}
                </span>
              ) : null}
              <span className="ml-auto whitespace-nowrap font-bold tabular-nums">{formatSoles(monto)}</span>
            </div>
            {/* Con un solo tipo no hay nada que comparar. */}
            {entries.length > 1 ? (
              <span
                aria-hidden
                className={cn("mt-1.5 block h-2 min-w-1 rounded-r-[4px]", barClass)}
                style={{ width: `${(monto / largest) * 100}%` }}
              />
            ) : null}
          </li>
        ))}
      </ul>
      {emptyTypes.length > 0 ? (
        <p className="mt-4 text-pretty text-[0.9375rem] text-ink-soft">
          Sin movimientos: {emptyTypes.join(", ")}.
        </p>
      ) : null}
    </>
  )
}
