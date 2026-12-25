"use client"

import { useEffect } from "react"
import Link from "next/link"

import { BRAND } from "@/lib/brand"
import { Button } from "@/components/ui/button"
import { ErrorState } from "@/components/ui/states"

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl items-center p-4">
      <title>{`Algo falló · ${BRAND.name}`}</title>
      <ErrorState
        title="Esta pantalla dejó de funcionar"
        body="Lo que ya guardaste no se perdió. Vuelve a intentarlo o regresa al inicio."
        onRetry={reset}
      >
        <Button asChild variant="outline">
          <Link href="/inicio">Ir al inicio</Link>
        </Button>
      </ErrorState>
    </main>
  )
}
