import * as React from "react"

import { cn } from "@/lib/utils"

/** Letrero azul marino con filete blanco: lo que ya está confirmado. */
export function Sign({
  className,
  children,
  hanging = false,
}: {
  className?: string
  children: React.ReactNode
  /** Sin esquinas superiores redondeadas: cuelga directo de la barra. */
  hanging?: boolean
}) {
  return (
    <div className={cn("on-dark relative h-full bg-sign text-sign-ink", hanging ? "rounded-b-sign" : "rounded-sign")}>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-1.5 rounded-[11px] border-2 border-sign-ink"
      />
      <div className={cn("relative px-6 py-7 sm:px-9 sm:py-9", className)}>{children}</div>
    </div>
  )
}

/** Cabecera de página: el título y, si hay, los totales confirmados. */
export function PageSign({
  title,
  lead,
  children,
}: {
  title: string
  lead: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <Sign hanging className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
      <div className="min-w-0">
        <h1 className="text-balance text-3xl font-extrabold leading-[1.1] tracking-[-0.01em] sm:text-4xl">
          {title}
        </h1>
        <div className="mt-2 max-w-[46ch] text-pretty text-lg leading-snug text-sign-soft">{lead}</div>
      </div>
      {children}
    </Sign>
  )
}

// La cifra se adapta al ancho de la pantalla y a su propio largo.
function figureSize(value: string, hero: boolean) {
  if (!hero) return "text-[clamp(1.375rem,6.4vw,1.75rem)] sm:text-3xl"
  return value.length > 12
    ? "text-[clamp(1.75rem,10vw,2.5rem)] sm:text-5xl"
    : "text-[clamp(2.25rem,12.3vw,3rem)] sm:text-6xl"
}

export function SignFigures({ children }: { children: React.ReactNode }) {
  return <dl className="w-full lg:max-w-[34rem]">{children}</dl>
}

export function SignFigure({
  name,
  detail,
  value,
  loading,
  hero = false,
}: {
  name: string
  detail?: string
  value: string
  loading: boolean
  hero?: boolean
}) {
  return (
    <div
      className={cn(
        "flex justify-between gap-x-3 gap-y-2 border-t-2 border-sign-line py-3.5 first:border-t-0 first:pt-0 last:pb-0",
        hero ? "flex-col sm:flex-row sm:items-baseline" : "flex-wrap items-baseline"
      )}
    >
      <dt className={cn("font-bold leading-tight", hero ? "text-xl sm:text-2xl" : "text-lg")}>
        {name}
        {detail ? (
          <span className="block text-[0.9375rem] font-normal text-sign-soft">{detail}</span>
        ) : null}
      </dt>
      <dd className={cn("ml-auto whitespace-nowrap font-extrabold leading-none", hero && "max-sm:ml-0", figureSize(value, hero))}>
        {loading ? (
          <>
            {/* Una cifra invisible reserva el alto y la línea base exactos. */}
            <span aria-hidden className="animate-pulse select-none rounded-control bg-sign-line text-transparent">
              {hero ? "S/ 0,000.00" : "S/ 000.00"}
            </span>
            <span className="sr-only">Cargando</span>
          </>
        ) : (
          value
        )}
      </dd>
    </div>
  )
}
