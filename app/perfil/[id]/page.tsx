"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"

import { requestJson, SessionExpiredError } from "@/lib/api"
import { formatLongDate, formatSoles } from "@/lib/format"
import { AppShell } from "@/components/app-shell"
import { Card } from "@/components/ui/card"
import { PageSign, SignFigure, SignFigures } from "@/components/ui/sign"
import { Bone, ErrorState } from "@/components/ui/states"

type Profile = { id: string; email: string; ahorro: number; createdAt: string; updatedAt: string }

/** Siempre muestra el perfil de la sesión, sea cual sea el id de la dirección. */
export default function PerfilPage() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [failed, setFailed] = useState(false)
  const router = useRouter()

  const load = useCallback(async () => {
    setFailed(false)
    try {
      setProfile(await requestJson<Profile>("/api/perfil/me"))
    } catch (error) {
      if (error instanceof SessionExpiredError) {
        router.replace("/login")
        return
      }
      console.error("Error al cargar el perfil:", error)
      setFailed(true)
    }
  }, [router])

  useEffect(() => {
    load()
  }, [load])

  const details = [
    { name: "Correo", value: profile?.email },
    { name: "Cuenta creada", value: profile && formatLongDate(new Date(profile.createdAt)) },
    { name: "Última actualización", value: profile && formatLongDate(new Date(profile.updatedAt)) },
    { name: "ID de usuario", value: profile?.id, mono: true },
  ]

  return (
    <AppShell
      title="Perfil"
      sign={
        <PageSign title="Tu perfil" lead="Los datos de tu cuenta.">
          <SignFigures>
            <SignFigure
              name="Ahorro"
              value={profile ? formatSoles(profile.ahorro) : "—"}
              loading={!profile && !failed}
            />
          </SignFigures>
        </PageSign>
      }
    >
      {failed ? (
        <ErrorState
          title="No pudimos cargar tu perfil"
          body="Revisa tu conexión y vuelve a intentarlo."
          onRetry={load}
        />
      ) : (
        <Card aria-label="Datos de la cuenta" aria-busy={!profile}>
          <dl>
            {details.map(({ name, value, mono }) => (
              <div
                key={name}
                className="gap-6 border-t border-line px-5 py-4 first:border-t-0 sm:flex sm:items-baseline sm:px-6"
              >
                <dt className="text-ink-soft sm:w-52 sm:shrink-0">{name}</dt>
                <dd
                  className={
                    mono ? "font-mono text-[0.9375rem] [overflow-wrap:anywhere]" : "text-lg font-semibold [overflow-wrap:anywhere]"
                  }
                >
                  {value ?? (
                    <>
                      <Bone className="my-1 h-5 w-48" />
                      <span className="sr-only">Cargando</span>
                    </>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </Card>
      )}
    </AppShell>
  )
}
