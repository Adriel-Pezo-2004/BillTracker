import * as React from "react"

import { cn } from "@/lib/utils"

function Card({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      data-slot="card"
      className={cn("overflow-hidden rounded-panel border border-line bg-panel", className)}
      {...props}
    />
  )
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn("flex items-baseline justify-between gap-3 px-5 py-4 sm:px-6", className)}
      {...props}
    />
  )
}

function CardTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return <h2 data-slot="card-title" className={cn("text-xl font-extrabold", className)} {...props} />
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn("px-5 pb-5 sm:px-6 sm:pb-6", className)} {...props} />
}

/** Franja gris que separa grupos dentro de una tarjeta. */
function CardBand({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-band"
      className={cn(
        "flex flex-wrap items-baseline gap-x-3 border-y border-line bg-sunken px-5 py-2.5 sm:px-6",
        className
      )}
      {...props}
    />
  )
}

/** Cuadrito de color que identifica un tipo de movimiento junto a su nombre. */
function Swatch({ className }: { className: string }) {
  return <span aria-hidden className={cn("inline-block size-2.5 shrink-0 rounded-[3px]", className)} />
}

export { Card, CardHeader, CardTitle, CardContent, CardBand, Swatch }
