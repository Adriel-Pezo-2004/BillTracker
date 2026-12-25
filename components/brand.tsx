import { cn } from "@/lib/utils"

/** Un recibo con su total. */
export function BillMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 32" aria-hidden className={className}>
      <path d="M3.5 1h21A2.5 2.5 0 0 1 27 3.5V31l-4.33-3.2L18.33 31 14 27.8 9.67 31l-4.34-3.2L1 31V3.5A2.5 2.5 0 0 1 3.5 1Z" fill="#85BEFF" />
      <g fill="none" stroke="#0A1628" strokeLinecap="round">
        <path d="M7 8.5h9M7 13.5h6" strokeWidth="2.6" />
        <path d="M7 20.5h14" strokeWidth="4" />
      </g>
    </svg>
  )
}

export function Wordmark({ className, size = "md" }: { className?: string; size?: "md" | "xl" }) {
  return (
    <span className={cn("inline-flex items-center", size === "xl" ? "gap-4" : "gap-2.5", className)}>
      <BillMark className={size === "xl" ? "h-12 w-auto sm:h-16" : "h-7 w-auto"} />
      <span
        className={cn(
          "translate-y-[0.06em] font-extrabold leading-none tracking-[-0.02em]",
          size === "xl" ? "text-[2.5rem] sm:text-6xl" : "text-2xl"
        )}
      >
        BillTracker
      </span>
    </span>
  )
}
