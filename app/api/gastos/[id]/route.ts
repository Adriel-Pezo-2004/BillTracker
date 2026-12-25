import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/session";

// Helper para extraer el id de la URL
function getIdFromRequest(request: Request) {
  const url = new URL(request.url);
  const parts = url.pathname.split("/");
  return parts[parts.length - 1];
}

// Obtener un gasto por ID
export async function GET(request: Request) {
  const id = getIdFromRequest(request);

  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: "Usuario no autenticado" }, { status: 401 });
    }

    const gasto = await prisma.gastos.findFirst({ where: { id, userId } });
    if (!gasto) {
      return NextResponse.json({ error: "No encontrado" }, { status: 404 });
    }
    return NextResponse.json(gasto);
  } catch (error) {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

// Editar un gasto por ID
export async function PUT(request: Request) {
  const id = getIdFromRequest(request);

  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: "Usuario no autenticado" }, { status: 401 });
    }

    // Solo campos editables: id, userId y usuario del body se ignoran
    const { nombre, gasto: monto, tipo, fecha } = await request.json();
    const gasto = await prisma.gastos.update({
      where: { id, userId },
      data: { nombre, gasto: monto, tipo, fecha },
    });
    return NextResponse.json(gasto);
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && (error as any).code === "P2025") {
      return NextResponse.json({ error: "Gasto no encontrado" }, { status: 404 });
    }
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

// Eliminar un gasto por ID
export async function DELETE(request: Request) {
  const id = getIdFromRequest(request);

  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: "Usuario no autenticado" }, { status: 401 });
    }

    await prisma.gastos.delete({ where: { id, userId } });
    return NextResponse.json({ message: "Eliminado" });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && (error as any).code === "P2025") {
      return NextResponse.json({ error: "Gasto no encontrado" }, { status: 404 });
    }
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
