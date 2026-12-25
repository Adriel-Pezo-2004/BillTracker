"use client"

import * as React from "react"
import { CircleAlert, CircleCheck, X } from "lucide-react"

import { cn } from "@/lib/utils"

type Tone = "success" | "error"

/** Resultado de una acción, dentro del formulario que la originó. */
export function Notice({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  const Icon = tone === "success" ? CircleCheck : CircleAlert
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-control border-2 px-4 py-3 text-ink",
        tone === "success" ? "border-earn bg-earn-soft" : "border-alert bg-alert-soft"
      )}
    >
      <Icon
        aria-hidden
        className={cn("mt-px size-5 shrink-0", tone === "success" ? "text-earn" : "text-alert")}
      />
      <div className="min-w-0 font-semibold leading-snug">{children}</div>
    </div>
  )
}

type ToastMessage = { tone: Tone; text: string }

const ToastContext = React.createContext<(message: ToastMessage) => void>(() => {})

export const useToast = () => React.useContext(ToastContext)

/**
 * Aviso breve para acciones sobre una lista. Los éxitos se retiran solos; los
 * errores se quedan hasta que la persona los cierra.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [message, setMessage] = React.useState<ToastMessage | null>(null)

  React.useEffect(() => {
    if (message?.tone !== "success") return
    const timer = window.setTimeout(() => setMessage(null), 5000)
    return () => window.clearTimeout(timer)
  }, [message])

  return (
    <ToastContext.Provider value={setMessage}>
      {children}
      <div
        aria-live={message?.tone === "error" ? "assertive" : "polite"}
        className="pointer-events-none fixed inset-x-3 top-[calc(0.75rem+env(safe-area-inset-top))] z-[60] flex justify-center md:inset-x-auto md:bottom-6 md:right-6 md:top-auto"
      >
        {message ? (
          <div
            data-toast
            className="on-dark pointer-events-auto flex w-full max-w-md animate-rise items-center gap-3 rounded-panel border-2 border-meter-edge bg-meter py-2 pl-4 pr-2 text-meter-ink"
          >
            {message.tone === "success" ? (
              <CircleCheck aria-hidden className="size-5 shrink-0 text-meter-good" />
            ) : (
              <CircleAlert aria-hidden className="size-5 shrink-0 text-meter-bad" />
            )}
            <p className="min-w-0 flex-1 py-1 font-semibold leading-snug">{message.text}</p>
            <button
              type="button"
              onClick={() => setMessage(null)}
              aria-label="Cerrar aviso"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-control text-meter-soft hover:text-meter-ink"
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
        ) : null}
      </div>
    </ToastContext.Provider>
  )
}
