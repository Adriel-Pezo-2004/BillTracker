import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/authOptions';
import { prisma } from '@/lib/prisma';
import { roundCents } from '@/lib/tarjeta';

export async function GET(request) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  const userId = session.user.id;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) return NextResponse.json({ error: 'No encontrado' }, { status: 404 });

  // El ahorro no se guarda: es lo que entró menos lo que salió, incluidos los pagos de la tarjeta
  const [ingresos, gastos, pagos] = await Promise.all([
    prisma.ingresos.aggregate({ where: { userId }, _sum: { ingresos: true } }),
    prisma.gastos.aggregate({ where: { userId }, _sum: { gasto: true } }),
    prisma.pagoTarjeta.aggregate({ where: { userId, descontado: true }, _sum: { monto: true } }),
  ]);
  const ahorro = roundCents((ingresos._sum.ingresos ?? 0) - (gastos._sum.gasto ?? 0) - (pagos._sum.monto ?? 0));

  return NextResponse.json({ ...user, ahorro });
}