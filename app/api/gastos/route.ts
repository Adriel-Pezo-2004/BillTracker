import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUserId } from '@/lib/session';

// Crear un gasto
export async function POST(request: Request) {
  const userId = await getSessionUserId();

  if (!userId) {
    return NextResponse.json({ error: 'Usuario no autenticado' }, { status: 401 });
  }

  // Solo campos editables: id, userId y usuario del body se ignoran
  const { nombre, gasto: monto, tipo, fecha } = await request.json();

  // Verifica que el usuario exista
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });
  if (!user) {
    return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });
  }

  const gasto = await prisma.gastos.create({
    data: {
      nombre,
      gasto: monto,
      tipo,
      fecha,
      usuario: { connect: { id: userId } }
    }
  });

  return NextResponse.json(gasto);
}

// Listar los gastos del usuario
export async function GET() {
  const userId = await getSessionUserId();

  if (!userId) {
    return NextResponse.json({ error: 'Usuario no autenticado' }, { status: 401 });
  }

  const gastos = await prisma.gastos.findMany({ where: { userId } });
  return NextResponse.json(gastos);
}
