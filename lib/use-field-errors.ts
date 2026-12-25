"use client"

import { useCallback, useState } from "react"

function messageFor(input: HTMLInputElement) {
  const { validity, type, min, step } = input
  if (validity.badInput) return "Escribe solo números."
  if (validity.valueMissing) return "Completa este campo."
  if (validity.typeMismatch && type === "email") {
    return "Escribe un correo válido, por ejemplo nombre@correo.com."
  }
  if (validity.rangeUnderflow) {
    return Number(min) === 0 ? "No puede ser un número negativo." : `El mínimo es ${min}.`
  }
  if (validity.stepMismatch) {
    return step === "0.01" ? "Usa como máximo dos decimales." : "Revisa los decimales."
  }
  return "Revisa este dato."
}

/**
 * Muestra las reglas nativas del formulario (required, min, step, type) como
 * mensajes junto a cada campo, en español, y lleva el foco al primer error.
 */
export function useFieldErrors() {
  const [errors, setErrors] = useState<Record<string, string>>({})

  const validate = useCallback((form: HTMLFormElement) => {
    const found: Record<string, string> = {}
    const invalid = Array.from(form.elements).filter(
      (element): element is HTMLInputElement =>
        element instanceof HTMLInputElement && Boolean(element.name) && !element.validity.valid
    )
    for (const input of invalid) found[input.name] = messageFor(input)
    setErrors(found)
    invalid[0]?.focus()
    return invalid.length === 0
  }, [])

  const fail = useCallback((name: string, message: string) => {
    setErrors({ [name]: message })
    document.querySelector<HTMLInputElement>(`input[name="${name}"]`)?.focus()
  }, [])

  const clear = useCallback((event: React.FormEvent<HTMLFormElement>) => {
    const name = (event.target as HTMLInputElement).name
    setErrors((current) => {
      if (!name || !current[name]) return current
      const next = { ...current }
      delete next[name]
      return next
    })
  }, [])

  return { errors, validate, fail, clear }
}
