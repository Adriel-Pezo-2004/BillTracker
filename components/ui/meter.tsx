import * as React from "react"

import { cn } from "@/lib/utils"

/** En una fuente monoespaciada el punto ocupa un dígito entero: aquí se junta. */
function Digits({ value }: { value: string }) {
  return value.split(/([.,])/).map((part, index) =>
    part === "." || part === "," ? (
      <span key={index} className="-mx-[0.16em]">
        {part}
      </span>
    ) : (
      part
    )
  )
}

/**
 * Pantalla oscura. Solo muestra valores que se calculan en vivo; lo ya guardado
 * va en el letrero azul.
 */
export function Meter({
  label,
  unit,
  value,
  sources,
  children,
}: {
  label: string
  unit: string
  /** `null` cuando todavía faltan datos. */
  value: string | null
  /** Ids de los campos que alimentan el cálculo. */
  sources: string
  children?: React.ReactNode
}) {
  return (
    <div className="on-dark rounded-panel border-2 border-meter-edge bg-meter px-4 py-3 text-meter-soft sm:px-5 sm:py-4">
      <output htmlFor={sources} className="block">
        <span className="font-bold leading-tight text-meter-ink">{label}</span>
        <span className="mt-1.5 flex items-baseline justify-between gap-3 font-mono text-glow">
          <span className="text-xl">{unit}</span>
          <span
            className={cn(
              "min-w-0 break-all text-right font-medium leading-none tracking-[-0.03em]",
              (value?.length ?? 0) > 11 ? "text-2xl sm:text-3xl" : "text-3xl sm:text-4xl"
            )}
          >
            {value !== null ? (
              <Digits value={value} />
            ) : (
              <>
                <span aria-hidden>- - -</span>
                <span className="sr-only">sin calcular</span>
              </>
            )}
          </span>
        </span>
      </output>
      {children ? (
        <div className="mt-2.5 border-t border-meter-edge pt-2 text-[0.9375rem] leading-snug">{children}</div>
      ) : null}
    </div>
  )
}
