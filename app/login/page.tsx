"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { useFieldErrors } from "@/lib/use-field-errors"
import { AuthScreen, PasswordField } from "@/components/auth-screen"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { Notice } from "@/components/ui/notice"

// Códigos que responde NextAuth (ver lib/authOptions.ts). Cualquier otro es una
// falla del servidor.
const LOGIN_ERRORS: Record<string, string> = {
  CredentialsSignin: "El correo o la contraseña no coinciden. Revísalos e intenta de nuevo.",
  TooManyAttempts: "Demasiados intentos. Espera 15 minutos e intenta de nuevo.",
}

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const { errors, validate, clear } = useFieldErrors()
  const router = useRouter()

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    if (!validate(event.currentTarget)) return
    setLoading(true)
    try {
      const result = await signIn("credentials", { email, password, redirect: false })
      if (result?.ok) {
        router.push("/inicio")
        return
      }
      setError(
        LOGIN_ERRORS[result?.error ?? ""] ?? "No pudimos iniciar tu sesión. Intenta de nuevo en un momento."
      )
    } catch (failure) {
      console.error("Error al iniciar sesión:", failure)
      setError("No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.")
    }
    setLoading(false)
  }

  return (
    <>
      <AuthScreen title="Inicia sesión" lead="Entra con tu correo y tu contraseña.">
        <form onSubmit={handleSubmit} onInput={clear} noValidate className="space-y-5">
          {error ? <Notice tone="error">{error}</Notice> : null}
          <Field
            label="Correo"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="nombre@correo.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={errors.email}
            required
          />
          <PasswordField
            value={password}
            onChange={setPassword}
            error={errors.password}
            autoComplete="current-password"
          />
          <Button type="submit" busy={loading} busyLabel="Ingresando…" className="w-full">
            Iniciar sesión
          </Button>
        </form>

        <p className="mt-6 border-t border-line pt-5">
          ¿No tienes una cuenta?{" "}
          <Link href="/registro" className="font-bold text-link underline underline-offset-4">
            Regístrate
          </Link>
        </p>
      </AuthScreen>
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client="ca-pub-8110656110632111"
        data-ad-slot="1234567890" // <-- pon aquí tu slot real si tienes uno
        data-ad-format="auto"
        data-full-width-responsive="true"
      ></ins>
    </>
  )
}
