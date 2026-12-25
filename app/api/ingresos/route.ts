import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUserId } from '@/lib/session';

export async function POST(request: Request) {
  const userId = await getSessionUserId();

  if (!userId) {
    return NextResponse.json({ error: 'Usuario no autenticado' }, { status: 401 });
  }

  // Solo campos editables: id, userId y usuario del body se ignoran
  const { nombre, ingresos, tipo, fecha } = await request.json();

  // Verifica que el usuario exista
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });
  if (!user) {
    return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });
  }

  const ingreso = await prisma.ingresos.create({
    data: {
      nombre,
      ingresos,
      tipo,
      fecha,
      usuario: { connect: { id: userId } }
    }
  });

  return NextResponse.json(ingreso);
}

// Listar los ingresos del usuario
export async function GET() {
  const userId = await getSessionUserId();

  if (!userId) {
    return NextResponse.json({ error: 'Usuario no autenticado' }, { status: 401 });
  }

  const ingresos = await prisma.ingresos.findMany({ where: { userId } });
  return NextResponse.json(ingresos);
}
