import { cn } from "@/lib/utils"

type SegmentedProps<T extends string> = {
  label: string
  value: T
  options: { value: T; label: string; count?: number }[]
  onChange: (value: T) => void
  className?: string
}

/** Elige qué lista se ve cuando no caben todas a la vez. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: SegmentedProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("grid auto-cols-fr grid-flow-col rounded-panel bg-ink p-1", className)}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "min-h-11 rounded-control px-1.5 py-1 font-bold leading-tight transition-colors duration-150 sm:px-3",
            value === option.value ? "bg-panel text-ink" : "text-panel"
          )}
        >
          {option.label}
          {option.count === undefined ? null : (
            // En pantallas angostas la cantidad va debajo: con miles de registros no cabe al lado.
            <span className="block font-normal tabular-nums min-[420px]:ml-1.5 min-[420px]:inline">{option.count}</span>
          )}
        </button>
      ))}
    </div>
  )
}
