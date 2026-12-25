import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getSessionUserId } from "@/lib/session"

// Obtener un ingreso por ID
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  try {
    const userId = await getSessionUserId()
    if (!userId) {
      return NextResponse.json({ error: "Usuario no autenticado" }, { status: 401 })
    }

    const ingreso = await prisma.ingresos.findFirst({ where: { id, userId } })
    if (!ingreso) {
      return NextResponse.json({ error: "No encontrado" }, { status: 404 })
    }
    return NextResponse.json(ingreso)
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && (error as any).code === "P2025") {
      return NextResponse.json({ error: "Ingreso no encontrado" }, { status: 404 })
    }
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 })
  }
}

// Editar un ingreso por ID
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  try {
    const userId = await getSessionUserId()
    if (!userId) {
      return NextResponse.json({ error: "Usuario no autenticado" }, { status: 401 })
    }

    // Solo campos editables: id, userId y usuario del body se ignoran
    const { nombre, ingresos, tipo, fecha } = await request.json()
    const ingreso = await prisma.ingresos.update({
      where: { id, userId },
      data: { nombre, ingresos, tipo, fecha },
    })
    return NextResponse.json(ingreso)
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && (error as any).code === "P2025") {
      return NextResponse.json({ error: "Ingreso no encontrado" }, { status: 404 })
    }
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 })
  }
}

// Eliminar un ingreso por ID
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  try {
    const userId = await getSessionUserId()
    if (!userId) {
      return NextResponse.json({ error: "Usuario no autenticado" }, { status: 401 })
    }

    await prisma.ingresos.delete({ where: { id, userId } })
    return NextResponse.json({ message: "Eliminado" })
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && (error as any).code === "P2025") {
      return NextResponse.json({ error: "Ingreso no encontrado" }, { status: 404 })
    }
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 })
  }
}
