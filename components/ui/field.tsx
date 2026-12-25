import * as React from "react"
import { ChevronDown, CircleAlert } from "lucide-react"

import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const frameClass = (error?: string) =>
  cn(
    "relative flex min-w-0 items-stretch rounded-control border-2 bg-panel transition-colors duration-150",
    "has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-focus",
    "has-[select:focus-visible]:outline-3 has-[select:focus-visible]:outline-offset-2 has-[select:focus-visible]:outline-focus",
    error ? "border-alert" : "border-edge hover:border-ink"
  )

type FieldProps = React.ComponentProps<"input"> & {
  label: string
  name: string
  /** Unidad visible antes del dato. `unitName` es cómo se lee en voz alta. */
  unit?: string
  unitName?: string
  hint?: string
  error?: string
  /** Control dentro del campo, por ejemplo "mostrar contraseña". */
  trailing?: React.ReactNode
}

function Field({
  label,
  name,
  id = name,
  unit,
  unitName,
  hint,
  error,
  trailing,
  className,
  ...input
}: FieldProps) {
  const hintId = hint ? `${id}-ayuda` : undefined
  const errorId = error ? `${id}-error` : undefined

  return (
    <div className={className}>
      <Label htmlFor={id} className="mb-2">
        <span>
          {label}
          {unitName ? <span className="sr-only">, en {unitName}</span> : null}
        </span>
      </Label>
      <div className={frameClass(error)}>
        {unit ? (
          <span
            aria-hidden
            className="flex shrink-0 select-none items-center pl-3.5 font-mono text-base text-ink-soft"
          >
            {unit}
          </span>
        ) : null}
        <Input
          id={id}
          name={name}
          aria-invalid={error ? true : undefined}
          aria-describedby={[errorId, hintId].filter(Boolean).join(" ") || undefined}
          {...input}
        />
        {trailing}
      </div>
      {error ? (
        <p id={errorId} className="mt-2 flex items-start gap-1.5 text-[0.9375rem] font-semibold text-alert">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={hintId} className="mt-2 text-[0.9375rem] text-ink-soft">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

type Option = { value: string; label: string }

type SelectFieldProps = Omit<React.ComponentProps<"select">, "onChange"> & {
  label: string
  name: string
  options: Option[]
  onChange: (value: string) => void
}

/** `select` nativo: en el móvil abre el selector del sistema. */
function SelectField({ label, name, id = name, options, onChange, className, ...select }: SelectFieldProps) {
  return (
    <div className={className}>
      <Label htmlFor={id} className="mb-2">
        {label}
      </Label>
      <div className={frameClass()}>
        <select
          id={id}
          name={name}
          onChange={(event) => onChange(event.target.value)}
          className="h-12 w-full min-w-0 cursor-pointer appearance-none truncate rounded-control bg-panel pl-3.5 pr-11 text-lg text-ink outline-none"
          {...select}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute right-3.5 top-1/2 size-5 -translate-y-1/2 text-ink-soft"
        />
      </div>
    </div>
  )
}

type RadioStripProps<T extends string> = {
  legend: string
  name: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  className?: string
}

/** Pocas opciones excluyentes, siempre a la vista. Son radios nativos. */
function RadioStrip<T extends string>({
  legend,
  name,
  value,
  options,
  onChange,
  className,
}: RadioStripProps<T>) {
  return (
    <fieldset className={className}>
      <legend className="mb-2 font-bold leading-tight">{legend}</legend>
      <div className="flex rounded-control border-2 border-edge bg-panel p-1">
        {options.map((option) => (
          <label key={option.value} className="flex flex-1 cursor-pointer">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span className="flex min-h-10 flex-1 items-center justify-center whitespace-nowrap rounded-[5px] px-1 text-[clamp(0.8125rem,4vw,0.9375rem)] font-semibold min-[360px]:px-2 text-ink-soft transition-colors duration-150 peer-checked:bg-ink peer-checked:text-panel peer-not-checked:hover:text-ink peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus sm:px-3">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export { Field, SelectField, RadioStrip }
