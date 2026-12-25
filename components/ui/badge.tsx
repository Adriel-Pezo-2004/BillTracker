import * as React from "react"

import { cn } from "@/lib/utils"

const TONES = {
  /** Pide atención sobre superficies oscuras. */
  glow: "bg-glow text-glow-ink",
  neutral: "bg-sunken text-ink-soft ring-1 ring-inset ring-line",
  info: "bg-ink text-panel",
  good: "bg-earn-soft text-ink [&_svg]:text-earn",
  bad: "bg-alert-soft text-ink [&_svg]:text-alert",
}

export type BadgeTone = keyof typeof TONES

/** Placa pequeña para un estado. El color acompaña a un icono y a un texto. */
function Badge({ className, tone = "glow", ...props }: React.ComponentProps<"span"> & { tone?: BadgeTone }) {
  return (
    <span
      data-slot="badge"
      className={cn(
        "inline-flex w-fit items-center gap-2 rounded-[6px] px-2.5 py-1 text-[0.9375rem] font-bold leading-tight [&_svg]:size-4 [&_svg]:shrink-0",
        TONES[tone],
        className
      )}
      {...props}
    />
  )
}

export { Badge }
