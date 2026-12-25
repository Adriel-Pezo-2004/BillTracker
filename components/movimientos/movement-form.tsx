"use client"

import * as React from "react"
import { Check } from "lucide-react"

import { formatNumber, formatSoles } from "@/lib/format"
import { KINDS, type Kind, type Movement, type MovementValues } from "@/lib/movimientos"
import { useFieldErrors } from "@/lib/use-field-errors"
import { Button } from "@/components/ui/button"
import { Dialog, DialogBody, DialogClose, DialogContent, DialogHeader } from "@/components/ui/dialog"
import { Field, SelectField } from "@/components/ui/field"
import { Meter } from "@/components/ui/meter"
import { Notice } from "@/components/ui/notice"

/** Qué se está creando o editando. Sin `item`, es un registro nuevo. */
export type FormTarget = { kind: Kind; item?: Movement }

type MovementFormProps = {
  target: FormTarget
  /**
   * Balance total sin contar este registro. `null` si el registro no entra en el
   * balance, como un cargo a la tarjeta de un corte anterior.
   */
  balanceBefore: number | null
  /** Devuelve el mensaje de error, o `null` si se guardó. */
  onSave: (target: FormTarget, values: MovementValues) => Promise<string | null>
}

function MovementForm({ target, balanceBefore, onSave }: MovementFormProps) {
  const { kind, item } = target
  const { tipos, effect } = KINDS[kind]
  const [nombre, setNombre] = React.useState(item?.nombre ?? "")
  const [monto, setMonto] = React.useState(item ? String(item.monto) : "")
  const [tipo, setTipo] = React.useState(item?.tipo ?? tipos[0])
  const [saving, setSaving] = React.useState(false)
  const [failure, setFailure] = React.useState<string | null>(null)
  const { errors, validate, clear } = useFieldErrors()

  // Un registro antiguo puede tener un tipo que ya no está en la lista.
  const options = tipos.includes(tipo) ? tipos : [tipo, ...tipos]
  const amount = monto === "" ? null : Number(monto)
  const balanceAfter = balanceBefore === null || amount === null ? null : balanceBefore + effect * amount

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFailure(null)
    if (!validate(event.currentTarget)) return
    setSaving(true)
    const error = await onSave(target, { nombre, monto: Number(monto), tipo })
    // Si se guardó, el diálogo ya se cerró.
    if (error) {
      setFailure(error)
      setSaving(false)
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} onInput={clear} className="flex flex-col gap-5 px-4 pb-4 sm:px-6 sm:pb-6">
      {failure ? <Notice tone="error">{failure}</Notice> : null}
      <Field
        label="Nombre"
        name="nombre"
        value={nombre}
        onChange={(event) => setNombre(event.target.value)}
        error={errors.nombre}
        autoComplete="off"
        required
      />
      <div className="grid items-start gap-5 sm:grid-cols-2">
        <Field
          label="Monto"
          name="monto"
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          unit="S/"
          unitName="soles"
          placeholder="0.00"
          value={monto}
          onChange={(event) => setMonto(event.target.value)}
          error={errors.monto}
          required
        />
        <SelectField
          label="Tipo"
          name="tipo"
          value={tipo}
          onChange={setTipo}
          options={options.map((option) => ({ value: option, label: option }))}
        />
      </div>

      {/* En el móvil va arriba, para verlo con el teclado abierto. */}
      <div className="max-sm:order-first">
        {balanceBefore === null ? (
          <p className="rounded-control bg-sunken px-4 py-3 text-pretty text-ink-soft">
            Este cargo es de un corte anterior: cambiarlo no mueve tu balance actual.
          </p>
        ) : (
          <Meter
            label="Tu balance total quedará en"
            unit="S/"
            value={balanceAfter === null ? null : formatNumber(balanceAfter)}
            sources="monto"
          >
            {amount === null ? (
              <p>Escribe el monto para calcularlo.</p>
            ) : (
              <p className="font-mono tabular-nums">
                {formatSoles(balanceBefore)} {effect === 1 ? "+" : "−"} {formatNumber(amount)}
              </p>
            )}
          </Meter>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" busy={saving} className="sm:flex-1">
          <Check aria-hidden />
          {item ? "Guardar cambios" : "Guardar"}
        </Button>
        <DialogClose asChild>
          <Button variant="outline" disabled={saving}>
            Cancelar
          </Button>
        </DialogClose>
      </div>
    </form>
  )
}

export function MovementFormDialog({
  target,
  onClose,
  ...form
}: Omit<MovementFormProps, "target"> & { target: FormTarget | null; onClose: () => void }) {
  return (
    <Dialog open={target !== null} onOpenChange={(open) => (open ? null : onClose())}>
      {target ? (
        <DialogContent
          // Empieza en el primer campo, no en el botón de cerrar.
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            ;(event.currentTarget as HTMLElement).querySelector("input")?.focus()
          }}
        >
          <DialogHeader
            title={target.item ? KINDS[target.kind].editTitle : KINDS[target.kind].createTitle}
            description={target.item ? "La fecha del registro no cambia." : "Se registra con la fecha de hoy."}
          />
          <DialogBody>
            <MovementForm target={target} {...form} />
          </DialogBody>
        </DialogContent>
      ) : null}
    </Dialog>
  )
}
