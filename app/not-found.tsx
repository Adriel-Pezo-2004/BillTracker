import Link from "next/link"

import { BRAND } from "@/lib/brand"
import { Button } from "@/components/ui/button"
import { Sign } from "@/components/ui/sign"

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl items-center p-4">
      <title>{`Página no encontrada · ${BRAND.name}`}</title>
      <Sign className="sm:px-12 sm:py-12">
        <h1 className="text-balance text-4xl font-extrabold leading-[1.1]">Esta página no existe</h1>
        <p className="mt-3 text-pretty text-lg text-sign-soft">
          La dirección cambió o tiene un error. Desde el inicio llegas a todo lo demás.
        </p>
        <Button asChild className="mt-7">
          <Link href="/inicio">Ir al inicio</Link>
        </Button>
      </Sign>
    </main>
  )
}
