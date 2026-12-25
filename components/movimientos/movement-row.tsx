"use client"

import * as React from "react"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { Lock, Pencil, Trash2 } from "lucide-react"

import { formatLongDate, formatSoles, parseDate } from "@/lib/format"
import { KINDS, type Kind, type Movement } from "@/lib/movimientos"
import { Button, IconButton } from "@/components/ui/button"

/** Día en grande. Lleva el mes porque un ciclo abarca dos. */
function DayBlock({ fecha }: { fecha: string | null }) {
  const date = parseDate(fecha)
  if (!date) return <span className="w-10 shrink-0 text-sm leading-tight text-ink-soft">Sin fecha</span>

  return (
    <time dateTime={date.toISOString()} className="block w-10 shrink-0">
      <span className="sr-only">{formatLongDate(date)}</span>
      <span aria-hidden className="block text-[0.9375rem] leading-none text-ink-soft">
        {format(date, "MMM", { locale: es })}
      </span>
      <span aria-hidden className="mt-1.5 block text-[1.75rem] font-extrabold leading-none tabular-nums">
        {date.getDate()}
      </span>
    </time>
  )
}

/** Confirma en la misma fila; si la persona se arrepiente, el foco vuelve al botón. */
export function InlineConfirm({
  question,
  confirmLabel,
  busyLabel,
  busy,
  onKeep,
  onConfirm,
}: {
  question: string
  confirmLabel: string
  busyLabel: string
  busy: boolean
  onKeep: () => void
  onConfirm: () => void
}) {
  const keepRef = React.useRef<HTMLButtonElement>(null)

  React.useEffect(() => {
    keepRef.current?.focus()
  }, [])

  return (
    <div
      role="group"
      aria-label={question}
      data-handles-escape
      onKeyDown={(event) => {
        if (event.key === "Escape" && !busy) onKeep()
      }}
      className="mt-4 flex animate-rise flex-col gap-3 rounded-control bg-alert-soft p-3 @md:flex-row @md:items-center @md:pl-4"
    >
      <p className="min-w-0 flex-1 text-pretty font-semibold leading-snug [overflow-wrap:anywhere]">{question}</p>
      <div className="flex gap-2">
        <Button
          ref={keepRef}
          variant="outline"
          size="sm"
          onClick={onKeep}
          disabled={busy}
          className="flex-1 @md:flex-none"
        >
          Conservar
        </Button>
        <Button
          variant="destructive"
          size="sm"
          busy={busy}
          busyLabel={busyLabel}
          onClick={onConfirm}
          className="flex-1 @md:flex-none"
        >
          {confirmLabel}
        </Button>
      </div>
    </div>
  )
}

export type RowActions = {
  onEdit: (item: Movement) => void
  /** Devuelve `false` si no se pudo eliminar. */
  onDelete: (item: Movement) => Promise<boolean>
}

export function MovementRow({
  kind,
  item,
  onEdit,
  onDelete,
  locked = false,
}: { kind: Kind; item: Movement; locked?: boolean } & RowActions) {
  const [confirming, setConfirming] = React.useState(false)
  const [deleting, setDeleting] = React.useState(false)
  const trashRef = React.useRef<HTMLButtonElement>(null)
  const { one } = KINDS[kind]

  const keep = () => {
    setConfirming(false)
    window.requestAnimationFrame(() => trashRef.current?.focus())
  }

  const confirm = async () => {
    setDeleting(true)
    const removed = await onDelete(item)
    if (!removed) {
      setDeleting(false)
      keep()
    }
  }

  return (
    <li className="@container border-t border-line px-5 py-4 first:border-t-0 sm:px-6">
      <div className="flex items-start gap-4">
        <DayBlock fecha={item.fecha} />
        <div className="min-w-0 flex-1 @md:flex @md:items-center @md:justify-between @md:gap-4">
          <div className="min-w-0">
            <p className="font-semibold leading-snug [overflow-wrap:anywhere]">{item.nombre}</p>
            <p className="text-[0.9375rem] leading-snug text-ink-soft">{item.tipo}</p>
          </div>
          <p className="mt-1.5 whitespace-nowrap text-xl font-extrabold leading-none tabular-nums @md:mt-0">
            {formatSoles(item.monto)}
          </p>
        </div>
        {locked ? (
          // Anular el pago del corte vuelve a habilitar la edición.
          <span className="flex size-11 shrink-0 items-center justify-center text-ink-soft" title="Corte pagado">
            <Lock aria-hidden className="size-4" />
            <span className="sr-only">Corte pagado: no se puede editar</span>
          </span>
        ) : (
          <div className="-my-1 -mr-2.5 flex shrink-0">
            <IconButton label={`Editar ${one} ${item.nombre}`} onClick={() => onEdit(item)}>
              <Pencil aria-hidden />
            </IconButton>
            <IconButton
              ref={trashRef}
              label={`Eliminar ${one} ${item.nombre}`}
              onClick={() => setConfirming(true)}
              aria-expanded={confirming}
              className="hover:text-alert"
            >
              <Trash2 aria-hidden />
            </IconButton>
          </div>
        )}
      </div>
      {confirming ? (
        <InlineConfirm
          question={`¿Eliminar ${one} “${item.nombre}” de ${formatSoles(item.monto)}?`}
          confirmLabel="Eliminar"
          busyLabel="Eliminando…"
          busy={deleting}
          onKeep={keep}
          onConfirm={confirm}
        />
      ) : null}
    </li>
  )
}
