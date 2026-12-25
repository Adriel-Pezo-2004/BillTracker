"use client"

import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { XIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { IconButton } from "@/components/ui/button"

const Dialog = DialogPrimitive.Root
const DialogClose = DialogPrimitive.Close

/**
 * Letrero blanco con filete. En el móvil se ancla arriba para que el teclado no
 * tape el formulario; el contenido largo se desplaza dentro.
 */
function DialogContent({
  className,
  children,
  onOpenAutoFocus,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content>) {
  // Los diálogos se abren por estado, sin DialogTrigger: hay que recordar desde
  // dónde se abrieron para devolver el foco al cerrar.
  const openerRef = React.useRef<HTMLElement | null>(null)

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-beam/75 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        onOpenAutoFocus={(event) => {
          openerRef.current = document.activeElement as HTMLElement | null
          onOpenAutoFocus?.(event)
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          const opener = openerRef.current
          const target = opener?.isConnected ? opener : document.getElementById("contenido")
          target?.focus()
        }}
        // Los avisos flotan encima del diálogo: tocarlos no debe cerrarlo.
        onInteractOutside={(event) => {
          if ((event.target as Element | null)?.closest?.("[data-toast]")) event.preventDefault()
        }}
        // Escape cierra primero lo que esté abierto dentro del diálogo.
        onEscapeKeyDown={(event) => {
          if ((event.target as Element | null)?.closest?.("[data-handles-escape]")) event.preventDefault()
        }}
        className={cn(
          "fixed inset-x-3 top-3 z-50 mx-auto flex max-h-[calc(100dvh-1.5rem)] max-w-lg flex-col rounded-sign bg-panel p-2 text-ink outline-none data-[state=open]:animate-rise",
          "sm:top-1/2 sm:max-h-[min(46rem,calc(100dvh-3rem))] sm:-translate-y-1/2",
          className
        )}
        {...props}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-1.5 z-20 rounded-[11px] border-2 border-ink"
        />
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

function DialogHeader({ title, description }: { title: string; description: React.ReactNode }) {
  return (
    <div className="flex shrink-0 items-start justify-between gap-3 pb-4 pl-4 pr-2 pt-3 sm:pl-6 sm:pr-3 sm:pt-4">
      <div className="min-w-0 pt-1.5">
        <DialogPrimitive.Title className="text-balance text-2xl font-extrabold leading-tight tracking-[-0.01em]">
          {title}
        </DialogPrimitive.Title>
        <DialogPrimitive.Description className="mt-1 text-pretty text-ink-soft">
          {description}
        </DialogPrimitive.Description>
      </div>
      <DialogClose asChild>
        <IconButton label="Cerrar">
          <XIcon aria-hidden />
        </IconButton>
      </DialogClose>
    </div>
  )
}

function DialogBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain", className)} {...props} />
}

export { Dialog, DialogClose, DialogContent, DialogHeader, DialogBody }
