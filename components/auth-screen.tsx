"use client"

import * as React from "react"
import { Banknote, ChartColumn, CreditCard, Eye, EyeOff, ReceiptText } from "lucide-react"

import { BRAND } from "@/lib/brand"
import { Wordmark } from "@/components/brand"
import { Field } from "@/components/ui/field"
import { Sign } from "@/components/ui/sign"

const TOPICS = [
  { icon: Banknote, name: "Ingresos", detail: "lo que recibes" },
  { icon: ReceiptText, name: "Gastos", detail: "en qué se va tu dinero" },
  { icon: CreditCard, name: "Tarjeta", detail: "lo que debes en el ciclo" },
  { icon: ChartColumn, name: "Dashboard", detail: "cada período, de un vistazo" },
]

/** Entrada a la app: de la barra cuelgan el letrero de marca y el formulario. */
export function AuthScreen({
  title,
  lead,
  children,
}: {
  title: string
  lead: string
  children: React.ReactNode
}) {
  return (
    <div className="min-h-dvh">
      <title>{`${title} · ${BRAND.name}`}</title>
      <div aria-hidden className="h-4 bg-beam sm:h-6" />
      <main className="mx-auto grid w-full max-w-xl gap-4 px-3 pb-12 sm:px-6 lg:max-w-6xl lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-8">
        <Sign hanging className="sm:px-10 lg:py-14">
          <Wordmark size="xl" />
          <p className="mt-5 max-w-[30ch] text-pretty text-lg leading-snug text-sign-soft sm:text-xl lg:mt-8">
            Tu dinero del mes, en números claros.
          </p>
          <ul className="mt-10 hidden border-t-2 border-sign-ink lg:block">
            {TOPICS.map((topic) => (
              <li
                key={topic.name}
                className="flex items-center gap-4 border-b border-sign-line py-3.5 last:border-b-0 last:pb-0"
              >
                <topic.icon aria-hidden className="size-6 shrink-0" />
                <span className="text-xl font-bold">{topic.name}</span>
                <span className="ml-auto text-right text-sign-soft">{topic.detail}</span>
              </li>
            ))}
          </ul>
        </Sign>

        <div className="relative rounded-sign bg-panel lg:rounded-t-none">
          <span
            aria-hidden
            className="pointer-events-none absolute inset-1.5 rounded-[11px] border-2 border-ink"
          />
          <div className="relative px-6 py-8 sm:px-10 sm:py-10 lg:py-14">
            <h1 className="text-3xl font-extrabold leading-tight tracking-[-0.01em]">{title}</h1>
            <p className="mt-1.5 text-lg text-ink-soft">{lead}</p>
            <div className="mt-7">{children}</div>
          </div>
        </div>
      </main>
    </div>
  )
}

export function PasswordField({
  value,
  onChange,
  error,
  autoComplete,
}: {
  value: string
  onChange: (value: string) => void
  error?: string
  autoComplete: "current-password" | "new-password"
}) {
  const [visible, setVisible] = React.useState(false)

  return (
    <Field
      label="Contraseña"
      name="password"
      type={visible ? "text" : "password"}
      autoComplete={autoComplete}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      error={error}
      required
      trailing={
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-pressed={visible}
          aria-label="Mostrar contraseña"
          title={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
          className="inline-flex w-12 shrink-0 items-center justify-center rounded-control text-ink-soft hover:text-ink"
        >
          {visible ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
        </button>
      }
    />
  )
}
