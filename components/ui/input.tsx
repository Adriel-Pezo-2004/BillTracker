import * as React from "react"

import { cn } from "@/lib/utils"

/** Sin borde ni foco propios: los pone el marco de `Field`. */
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-12 w-full min-w-0 flex-1 rounded-control bg-transparent px-3.5 text-lg tabular-nums text-ink outline-none placeholder:text-ink-soft disabled:cursor-not-allowed disabled:opacity-70",
        className
      )}
      {...props}
    />
  )
}

export { Input }
