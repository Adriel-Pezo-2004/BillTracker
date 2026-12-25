import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { Loader2 } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * default     → la acción principal de la pantalla: placa azul con filete blanco
 * outline     → acción secundaria sobre superficies claras
 * destructive → confirmar una eliminación
 * ghost       → acción dentro de una fila o de un encabezado
 */
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2.5 rounded-control text-center font-bold leading-tight transition-colors duration-150 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-70 disabled:active:translate-y-0 [&_svg]:pointer-events-none [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-lamp text-lamp-ink shadow-keyline hover:bg-lamp-strong",
        outline: "border-2 border-edge bg-panel text-ink hover:border-ink hover:bg-sunken",
        destructive: "bg-alert text-alert-ink hover:bg-alert-strong",
        ghost: "text-ink-soft hover:bg-sunken hover:text-ink",
      },
      size: {
        default: "min-h-12 px-5 py-2.5",
        sm: "min-h-11 px-4 py-2",
        icon: "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    busy?: boolean
    busyLabel?: string
  }

function Button({
  className,
  variant,
  size,
  asChild = false,
  busy = false,
  busyLabel = "Guardando…",
  type = "button",
  disabled,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size, className }))

  if (asChild) {
    return (
      <Slot data-slot="button" className={classes} {...props}>
        {children}
      </Slot>
    )
  }

  return (
    <button
      data-slot="button"
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={classes}
      {...props}
    >
      {busy ? (
        <>
          <Loader2 aria-hidden className="animate-spin" />
          {busyLabel}
        </>
      ) : (
        children
      )}
    </button>
  )
}

/** Botón de solo icono: 44 × 44 px y nombre accesible obligatorio. */
function IconButton({ label, ...props }: Omit<ButtonProps, "size" | "asChild"> & { label: string }) {
  return <Button variant="ghost" size="icon" aria-label={label} title={label} {...props} />
}

export { Button, IconButton, buttonVariants }
