import * as React from "react"
import { RotateCw, TriangleAlert, type LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export function Bone({ className }: { className?: string }) {
  return <span aria-hidden className={cn("block animate-pulse rounded-[5px] bg-line", className)} />
}

export function ListSkeleton({ label, rows = 4 }: { label: string; rows?: number }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, row) => (
        <div
          key={row}
          className="flex items-center gap-5 border-t border-line px-5 py-5 first:border-t-0 sm:px-6"
        >
          <Bone className="h-12 w-10" />
          <div className="flex-1 space-y-3">
            <Bone className="h-4 w-2/3" />
            <Bone className="h-4 w-2/5" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon: LucideIcon
  title: string
  body: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-start gap-4 px-5 pb-7 pt-2 sm:px-6">
      <Icon aria-hidden className="size-8 text-link" strokeWidth={1.75} />
      <div>
        <p className="text-xl font-bold leading-tight">{title}</p>
        <p className="mt-1.5 max-w-[44ch] text-pretty text-ink-soft">{body}</p>
      </div>
      {action}
    </div>
  )
}

export function ErrorState({
  title,
  body,
  onRetry,
  children,
}: {
  title: string
  body: string
  onRetry?: () => void
  children?: React.ReactNode
}) {
  return (
    <div role="alert" className="rounded-panel border-2 border-alert bg-panel p-5 sm:p-7">
      <TriangleAlert aria-hidden className="size-8 text-alert" strokeWidth={1.75} />
      <h2 className="mt-4 text-xl font-bold leading-tight">{title}</h2>
      <p className="mt-1.5 max-w-[52ch] text-pretty text-ink-soft">{body}</p>
      <div className="mt-5 flex flex-wrap gap-3">
        {onRetry ? (
          <Button onClick={onRetry}>
            <RotateCw aria-hidden />
            Reintentar
          </Button>
        ) : null}
        {children}
      </div>
    </div>
  )
}
