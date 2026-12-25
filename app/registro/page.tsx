"use client"

import { useState } from "react"
import Link from "next/link"

import { useFieldErrors } from "@/lib/use-field-errors"
import { AuthScreen, PasswordField } from "@/components/auth-screen"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { Notice } from "@/components/ui/notice"

export default function RegistroPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [created, setCreated] = useState(false)
  const { errors, validate, clear } = useFieldErrors()

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    if (!validate(event.currentTarget)) return
    setLoading(true)
    try {
      const response = await fetch("/api/registro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })
      if (response.ok) {
        setCreated(true)
      } else {
        const data = await response.json().catch(() => null)
        setError(data?.error || "No pudimos crear tu cuenta. Intenta de nuevo.")
      }
    } catch (failure) {
      console.error("Error al registrar:", failure)
      setError("No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.")
    }
    setLoading(false)
  }

  if (created) {
    return (
      <AuthScreen title="Tu cuenta está lista" lead="Inicia sesión para empezar a registrar.">
        <div className="space-y-5">
          <Notice tone="success">Creamos tu cuenta con {email}.</Notice>
          <Button asChild className="w-full">
            <Link href="/login">Iniciar sesión</Link>
          </Button>
        </div>
      </AuthScreen>
    )
  }

  return (
    <AuthScreen title="Crea tu cuenta" lead="Solo necesitas un correo y una contraseña.">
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
          autoComplete="new-password"
        />
        <Button type="submit" busy={loading} busyLabel="Creando tu cuenta…" className="w-full">
          Crear cuenta
        </Button>
      </form>

      <p className="mt-6 border-t border-line pt-5">
        ¿Ya tienes una cuenta?{" "}
        <Link href="/login" className="font-bold text-link underline underline-offset-4">
          Inicia sesión
        </Link>
      </p>
    </AuthScreen>
  )
}
