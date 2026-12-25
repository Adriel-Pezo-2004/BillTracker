"use client"

import * as React from "react"
import { Plus } from "lucide-react"

import { cycleName, cycleRange, groupByCycle } from "@/lib/ciclo"
import { formatSoles, plural } from "@/lib/format"
import { byNewest, KINDS, sumMontos, type Kind, type Movement } from "@/lib/movimientos"
import { MovementRow, type RowActions } from "@/components/movimientos/movement-row"
import { Button } from "@/components/ui/button"
import { Card, CardBand, CardHeader, CardTitle, Swatch } from "@/components/ui/card"
import { Dialog, DialogBody, DialogContent, DialogHeader } from "@/components/ui/dialog"
import { EmptyState, ListSkeleton } from "@/components/ui/states"

const RECENT = 5

type LedgerProps = RowActions & {
  kind: Kind
  items: Movement[]
  total: number
  /** Qué suma el total, por ejemplo "Ciclo de diciembre 2026". */
  scope: string
  loading: boolean
  onCreate: () => void
  onShowAll: () => void
  headingRef: React.Ref<HTMLHeadingElement>
  /** Cargos de un corte pagado: se ven, pero no se editan. */
  isLocked?: (item: Movement) => boolean
  className?: string
}

/** Total de un tipo de movimiento y sus últimos registros. */
export function MovementLedger({
  kind,
  items,
  total,
  scope,
  loading,
  onCreate,
  onShowAll,
  headingRef,
  isLocked,
  className,
  ...actions
}: LedgerProps) {
  const { title, createTitle, emptyTitle, emptyBody, icon, swatch } = KINDS[kind]
  const recent = byNewest(items).slice(0, RECENT)
  const headingId = `titulo-${kind}`

  return (
    <Card aria-labelledby={headingId} className={className}>
      <CardHeader className="flex-wrap gap-y-1">
        <div>
          <CardTitle
            id={headingId}
            ref={headingRef}
            tabIndex={-1}
            className="flex w-fit items-center gap-2 leading-tight"
          >
            <Swatch className={swatch} />
            {title}
          </CardTitle>
          <p className="mt-0.5 text-[0.9375rem] text-ink-soft">{scope}</p>
        </div>
        <p className="ml-auto whitespace-nowrap text-xl font-extrabold tabular-nums">
          {loading ? (
            <span aria-hidden className="animate-pulse select-none rounded-[5px] bg-line text-transparent">
              S/ 000.00
            </span>
          ) : (
            formatSoles(total)
          )}
        </p>
      </CardHeader>

      {loading ? (
        <div className="border-t border-line">
          <ListSkeleton label={`Cargando: ${title}`} />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={icon}
          title={emptyTitle}
          body={emptyBody}
          action={
            <Button variant="outline" onClick={onCreate}>
              <Plus aria-hidden />
              {createTitle}
            </Button>
          }
        />
      ) : (
        <>
          <CardBand className="text-[0.9375rem] text-ink-soft">
            {items.length > RECENT
              ? `Últimos ${RECENT} de ${plural(items.length, "registro", "registros")}`
              : plural(items.length, "registro", "registros")}
          </CardBand>
          <ul>
            {recent.map((item) => (
              <MovementRow key={item.id} kind={kind} item={item} locked={isLocked?.(item)} {...actions} />
            ))}
          </ul>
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

/** Historial completo de un tipo, agrupado por ciclo contable. */
export function AllMovementsDialog({
  kind,
  items,
  onClose,
  onDelete,
  onEdit,
}: RowActions & { kind: Kind | null; items: Movement[]; onClose: () => void }) {
  const bodyRef = React.useRef<HTMLDivElement>(null)

  return (
    <Dialog open={kind !== null} onOpenChange={(open) => (open ? null : onClose())}>
      {kind ? (
        <DialogContent className="max-w-3xl sm:max-h-[calc(100dvh-5rem)]">
          <DialogHeader
            title={KINDS[kind].allTitle}
            description={`${plural(items.length, "registro", "registros")}, ${formatSoles(sumMontos(items))} en total`}
          />
          <DialogBody ref={bodyRef} tabIndex={-1} className="rounded-b-[8px] outline-none">
            {items.length === 0 ? (
              <EmptyState icon={KINDS[kind].icon} title={KINDS[kind].emptyTitle} body={KINDS[kind].emptyBody} />
            ) : (
              groupByCycle(byNewest(items)).map((group) => (
                <section key={group.key}>
                  <CardBand className="sticky top-0 z-10">
                    <h3 className="font-bold">
                      {group.cycle ? `Ciclo de ${cycleName(group.cycle)}` : "Sin fecha"}
                    </h3>
                    {group.cycle ? (
                      <span className="text-[0.9375rem] text-ink-soft">{cycleRange(group.cycle)}</span>
                    ) : null}
                    <span className="ml-auto whitespace-nowrap font-bold tabular-nums">
                      {formatSoles(sumMontos(group.items))}
                    </span>
                  </CardBand>
                  <ul>
                    {group.items.map((item) => (
                      <MovementRow
                        key={item.id}
                        kind={kind}
                        item={item}
                        onEdit={onEdit}
                        onDelete={async (target) => {
                          const removed = await onDelete(target)
                          if (removed) bodyRef.current?.focus()
                          return removed
                        }}
                      />
                    ))}
                  </ul>
                </section>
              ))
            )}
          </DialogBody>
        </DialogContent>
      ) : null}
    </Dialog>
  )
}
