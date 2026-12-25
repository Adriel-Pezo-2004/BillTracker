import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSessionUserId } from "@/lib/session"

// GET - Obtener todos los gastos de tarjeta de crédito del usuario
export async function GET() {
  try {
    const userId = await getSessionUserId()

    if (!userId) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 })
    }

    const tarjetaCredito = await prisma.tarjetaCredito.findMany({
      where: { userId },
      orderBy: { fecha: "desc" },
    })

    return NextResponse.json(tarjetaCredito)
  } catch (error) {
    console.error("Error al obtener gastos de tarjeta:", error)
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 })
  }
}

// POST - Crear un nuevo gasto de tarjeta de crédito
export async function POST(request: NextRequest) {
  try {
    const userId = await getSessionUserId()

    if (!userId) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 })
    }

    const { nombre, gasto, tipo } = await request.json()

    if (!nombre || gasto === undefined || !tipo) {
      return NextResponse.json({ error: "Faltan campos requeridos" }, { status: 400 })
    }

    const nuevoGastoTarjeta = await prisma.tarjetaCredito.create({
      data: {
        nombre,
        gasto: Number.parseFloat(gasto),
        tipo,
        userId,
      },
    })

    return NextResponse.json(nuevoGastoTarjeta, { status: 201 })
  } catch (error) {
    console.error("Error al crear gasto de tarjeta:", error)
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 })
  }
}
