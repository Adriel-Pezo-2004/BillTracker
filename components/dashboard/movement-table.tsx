import { formatShortDate, formatSoles, parseDate } from "@/lib/format"
import type { Movement } from "@/lib/movimientos"
import { cn } from "@/lib/utils"

const cell = "px-3 py-3 first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6"

/** En pantallas angostas la fecha y el tipo pasan debajo del nombre. */
export function MovementTable({
  caption,
  items,
  stickyHeader = false,
}: {
  caption: string
  items: Movement[]
  stickyHeader?: boolean
}) {
  return (
    <table className="w-full border-separate border-spacing-0">
      <caption className="sr-only">{caption}</caption>
      <thead
        className={cn(
          "bg-sunken text-left text-[0.9375rem] text-ink-soft [&_th]:border-y [&_th]:font-semibold",
          stickyHeader && "sticky top-0 z-10"
        )}
      >
        <tr>
          <th scope="col" className={cn(cell, "hidden py-2.5 sm:table-cell")}>
            Fecha
          </th>
          <th scope="col" className={cn(cell, "py-2.5 max-sm:pl-5")}>
            Nombre
          </th>
          <th scope="col" className={cn(cell, "hidden py-2.5 sm:table-cell")}>
            Tipo
          </th>
          <th scope="col" className={cn(cell, "py-2.5 text-right")}>
            Monto
          </th>
        </tr>
      </thead>
      <tbody className="[&_td]:border-b [&_tr:last-child_td]:border-b-0">
        {items.map((item) => {
          const date = parseDate(item.fecha)
          const when = date ? formatShortDate(date) : "Sin fecha"
          return (
            <tr key={item.id} className="align-baseline">
              <td
                className={cn(
                  cell,
                  "hidden whitespace-nowrap text-[0.9375rem] tabular-nums text-ink-soft sm:table-cell"
                )}
              >
                {when}
              </td>
              <td className={cn(cell, "font-semibold leading-snug [overflow-wrap:anywhere] max-sm:pl-5")}>
                {item.nombre}
                <span className="flex flex-wrap gap-x-3 text-[0.9375rem] font-normal text-ink-soft sm:hidden">
                  <span>{when}</span>
                  <span>{item.tipo}</span>
                </span>
              </td>
              <td className={cn(cell, "hidden text-ink-soft sm:table-cell")}>{item.tipo}</td>
              <td className={cn(cell, "whitespace-nowrap text-right font-bold tabular-nums")}>
                {formatSoles(item.monto)}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
