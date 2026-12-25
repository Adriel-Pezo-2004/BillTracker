"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"
import { ChartColumn, CreditCard, Loader2, LogOut, UserRound, Wallet, type LucideIcon } from "lucide-react"

import { BRAND } from "@/lib/brand"
import { cn } from "@/lib/utils"
import { Wordmark } from "@/components/brand"
import { useToast } from "@/components/ui/notice"

type Section = { href: string; label: string; icon: LucideIcon; root: string }

const SECTIONS: Section[] = [
  { href: "/inicio", label: "Inicio", icon: Wallet, root: "/inicio" },
  { href: "/tarjeta", label: "Tarjeta", icon: CreditCard, root: "/tarjeta" },
  { href: "/dashboard", label: "Dashboard", icon: ChartColumn, root: "/dashboard" },
  { href: "/perfil/me", label: "Perfil", icon: UserRound, root: "/perfil" },
]

function LogoutButton() {
  const toast = useToast()
  const [leaving, setLeaving] = React.useState(false)

  const handleLogout = async () => {
    setLeaving(true)
    try {
      // La crea el middleware y no la borra NextAuth.
      document.cookie = "userId=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;"
      await signOut({ callbackUrl: "/login" })
    } catch (error) {
      console.error("Error al cerrar sesión:", error)
      setLeaving(false)
      toast({ tone: "error", text: "No pudimos cerrar tu sesión. Intenta de nuevo." })
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={leaving}
      className="-mr-3 inline-flex min-h-11 shrink-0 items-center gap-2 rounded-control px-3 font-semibold text-beam-soft transition-colors duration-150 hover:text-beam-ink disabled:opacity-70"
    >
      {leaving ? (
        <Loader2 aria-hidden className="size-5 animate-spin" />
      ) : (
        <LogOut aria-hidden className="size-5" />
      )}
      <span className="max-[359px]:sr-only md:max-lg:sr-only">{leaving ? "Cerrando…" : "Cerrar sesión"}</span>
    </button>
  )
}

/**
 * Estructura de las páginas con sesión: la barra oscura lleva la navegación y de
 * ella cuelga el letrero de cada página.
 */
export function AppShell({
  title,
  sign,
  children,
}: {
  title: string
  sign: React.ReactNode
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const currentState = (section: Section) => (pathname.startsWith(section.root) ? "page" : undefined)

  return (
    <>
      <title>{`${title} · ${BRAND.name}`}</title>
      <a
        href="#contenido"
        className="sr-only z-50 rounded-control bg-lamp px-4 py-3 font-bold text-lamp-ink focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Saltar al contenido
      </a>

      <header className="on-dark bg-beam text-beam-ink">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/inicio" className="rounded-control py-2">
            <Wordmark />
            <span className="sr-only">, ir al inicio</span>
          </Link>

          <nav aria-label="Principal" className="hidden h-full md:block">
            <ul className="flex h-full items-end">
              {SECTIONS.map((section) => (
                <li key={section.root}>
                  <Link
                    href={section.href}
                    aria-current={currentState(section)}
                    className={cn(
                      "flex h-12 items-center gap-2 rounded-t-[10px] px-3 font-bold lg:px-4 transition-colors duration-150",
                      currentState(section) ? "bg-sign text-sign-ink" : "text-beam-soft hover:text-beam-ink"
                    )}
                  >
                    <section.icon aria-hidden className="size-5 shrink-0" />
                    {section.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <LogoutButton />
        </div>
      </header>

      <main
        id="contenido"
        tabIndex={-1}
        className="mx-auto max-w-6xl px-3 pb-32 outline-none sm:px-6 md:pb-20"
      >
        {sign}
        <div className="mt-5 sm:mt-7">{children}</div>
      </main>

      <nav
        aria-label="Principal"
        className="on-dark fixed inset-x-0 bottom-0 z-30 bg-beam pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="grid grid-cols-4">
          {SECTIONS.map((section) => (
            <li key={section.root}>
              <Link
                href={section.href}
                aria-current={currentState(section)}
                className={cn(
                  "flex h-[4.25rem] flex-col items-center justify-center gap-1.5 text-[clamp(0.75rem,3.6vw,0.875rem)] font-bold leading-none -outline-offset-4",
                  currentState(section) ? "bg-sign text-sign-ink" : "text-beam-soft"
                )}
              >
                <section.icon
                  aria-hidden
                  className="size-6"
                  strokeWidth={currentState(section) ? 2.25 : 1.75}
                />
                {section.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  )
}
