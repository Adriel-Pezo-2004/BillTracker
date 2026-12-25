"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"

import { RequestError, requestJson, SessionExpiredError } from "@/lib/api"
import { cycleKey, cycleName } from "@/lib/ciclo"
import { formatSoles } from "@/lib/format"
import {
  KINDS,
  sumMontos,
  toBody,
  toMovement,
  type Kind,
  type Movement,
  type MovementValues,
} from "@/lib/movimientos"
import {
  buildStatements,
  paidFromSavings,
  roundCents,
  statementOf,
  totalDebt,
  type Payment,
  type Statement,
} from "@/lib/tarjeta"
import { useToast } from "@/components/ui/notice"

export type Records = Record<Kind, Movement[]> & { pagos: Payment[] }

export type CardStatement = Statement<Movement>

type LoadState = "loading" | "ready" | "failed"

const EMPTY: Records = { ingreso: [], gasto: [], tarjeta: [], pagos: [] }

/** Registros de la persona, sus totales y las acciones que los cambian. */
export function useRecords() {
  const [records, setRecords] = useState<Records>(EMPTY)
  const [state, setState] = useState<LoadState>("loading")
  // Se fija en el navegador al cargar: el servidor puede estar en otra zona horaria.
  const [now, setNow] = useState<Date | null>(null)
  const router = useRouter()
  const toast = useToast()

  const load = useCallback(async () => {
    setState("loading")
    try {
      const data = await requestJson<{ ingresos?: []; gastos?: []; tarjeta?: []; pagos?: Payment[] }>("/api/dashboard")
      setRecords({
        ingreso: (data.ingresos ?? []).map(toMovement),
        gasto: (data.gastos ?? []).map(toMovement),
        tarjeta: (data.tarjeta ?? []).map(toMovement),
        pagos: data.pagos ?? [],
      })
      setNow(new Date())
      setState("ready")
    } catch (error) {
      if (error instanceof SessionExpiredError) {
        router.replace("/login")
        return
      }
      console.error("Error al cargar los registros:", error)
      setState("failed")
    }
  }, [router])

  useEffect(() => {
    load()
  }, [load])

  const statements = useMemo<CardStatement[]>(
    () => (now ? buildStatements(records.tarjeta, records.pagos, now) : []),
    [records.tarjeta, records.pagos, now]
  )

  const totals = useMemo(() => {
    const ingreso = sumMontos(records.ingreso)
    const gasto = sumMontos(records.gasto)
    const ahorros = roundCents(ingreso - gasto - paidFromSavings(records.pagos))
    const deuda = totalDebt(statements)
    return { ingreso, gasto, ahorros, deuda, balance: roundCents(ahorros - deuda) }
  }, [records, statements])

  const statementFor = (item: Movement) => {
    const key = item.fecha ? cycleKey(statementOf(new Date(item.fecha))) : null
    return statements.find((statement) => statement.key === key) ?? null
  }

  /** Devuelve el mensaje de error, o `null` si se guardó. */
  const save = async (kind: Kind, item: Movement | undefined, values: MovementValues) => {
    const { endpoint, saved: savedText } = KINDS[kind]
    try {
      const saved = toMovement(
        await requestJson(item ? `${endpoint}/${item.id}` : endpoint, {
          method: item ? "PUT" : "POST",
          body: toBody(kind, values),
        })
      )
      setRecords((current) => ({
        ...current,
        [kind]: item
          ? current[kind].map((entry) => (entry.id === item.id ? saved : entry))
          : [saved, ...current[kind]],
      }))
      toast({ tone: "success", text: item ? "Cambios guardados." : savedText })
      return null
    } catch (error) {
      if (error instanceof SessionExpiredError) return "Tu sesión terminó. Vuelve a iniciar sesión para guardar."
      if (error instanceof RequestError && error.status === 409) return error.message
      console.error("Error al guardar:", error)
      return "No pudimos guardarlo. Revisa tu conexión e intenta de nuevo."
    }
  }

  /** Devuelve `false` si no se pudo eliminar. */
  const remove = async (kind: Kind, item: Movement) => {
    try {
      await requestJson(`${KINDS[kind].endpoint}/${item.id}`, { method: "DELETE" })
      setRecords((current) => ({ ...current, [kind]: current[kind].filter((entry) => entry.id !== item.id) }))
      toast({ tone: "success", text: `${KINDS[kind].removed} Tus totales ya están al día.` })
      return true
    } catch (error) {
      console.error("Error al eliminar:", error)
      toast({
        tone: "error",
        text:
          error instanceof SessionExpiredError
            ? "Tu sesión terminó. Vuelve a iniciar sesión para eliminar."
            : error instanceof RequestError && error.status === 409
              ? error.message
              : "No pudimos eliminarlo. Intenta de nuevo.",
      })
      return false
    }
  }

  /** Paga un corte completo. Devuelve el mensaje de error, o `null` si quedó pagado. */
  const pay = async (statement: CardStatement, descontar: boolean) => {
    try {
      const payment = await requestJson<Payment>("/api/tarjeta-credito/pagos", {
        method: "POST",
        body: { ciclo: statement.key, descontar },
      })
      setRecords((current) => ({ ...current, pagos: [...current.pagos, payment] }))
      toast({
        tone: "success",
        text: payment.descontado
          ? `Corte de ${cycleName(statement.cycle)} pagado. Descontamos ${formatSoles(payment.monto)} de tus ahorros.`
          : `Corte de ${cycleName(statement.cycle)} marcado como pagado.`,
      })
      return null
    } catch (error) {
      if (error instanceof SessionExpiredError) return "Tu sesión terminó. Vuelve a iniciar sesión para pagar."
      if (error instanceof RequestError && error.status === 409) return error.message
      console.error("Error al pagar la tarjeta:", error)
      return "No pudimos registrar el pago. Revisa tu conexión e intenta de nuevo."
    }
  }

  /** Anula el pago de un corte: el monto vuelve a los ahorros. */
  const undoPayment = async (statement: CardStatement) => {
    try {
      await requestJson(`/api/tarjeta-credito/pagos/${statement.key}`, { method: "DELETE" })
      setRecords((current) => ({
        ...current,
        pagos: current.pagos.filter((payment) => payment.ciclo !== statement.key),
      }))
      toast({
        tone: "success",
        text: statement.payment?.descontado
          ? `Pago anulado. ${formatSoles(statement.payment.monto)} volvieron a tus ahorros.`
          : "Pago anulado.",
      })
      return true
    } catch (error) {
      console.error("Error al anular el pago:", error)
      toast({
        tone: "error",
        text:
          error instanceof SessionExpiredError
            ? "Tu sesión terminó. Vuelve a iniciar sesión para anularlo."
            : "No pudimos anular el pago. Intenta de nuevo.",
      })
      return false
    }
  }

  return { records, state, now, load, statements, totals, statementFor, save, remove, pay, undoPayment }
}
