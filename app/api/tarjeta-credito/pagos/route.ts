import { type NextRequest, NextResponse } from 'next/server';
import { cycleKey } from '@/lib/ciclo';
import { paymentFields, paymentId } from '@/lib/pagos';
import { prisma } from '@/lib/prisma';
import { getSessionUserId } from '@/lib/session';
import { isClosed, isTracked, parseStatementKey, roundCents, statementRange } from '@/lib/tarjeta';

// GET - Pagos de la tarjeta del usuario
export async function GET() {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const pagos = await prisma.pagoTarjeta.findMany({ where: { userId }, select: paymentFields });
    return NextResponse.json(pagos);
  } catch (error) {
    console.error('Error al obtener pagos de tarjeta:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

// POST - Pagar un corte completo. El monto lo calcula el servidor con los cargos guardados.
export async function POST(request: NextRequest) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const { ciclo, descontar } = await request.json();
    const cycle = parseStatementKey(ciclo);
    if (!cycle) {
      return NextResponse.json({ error: 'Corte no válido' }, { status: 400 });
    }
    if (!isClosed(cycle, new Date())) {
      return NextResponse.json({ error: 'Este corte todavía no cierra.' }, { status: 409 });
    }

    const cargos = await prisma.tarjetaCredito.findMany({
      where: { userId, fecha: statementRange(cycle) },
      select: { gasto: true },
    });
    const monto = roundCents(cargos.reduce((total, cargo) => total + cargo.gasto, 0));
    if (monto <= 0) {
      return NextResponse.json({ error: 'Este corte no tiene nada por pagar.' }, { status: 409 });
    }

    const key = cycleKey(cycle);
    const pago = await prisma.pagoTarjeta.create({
      data: {
        id: paymentId(userId, key),
        ciclo: key,
        monto,
        descontado: isTracked(cycle) || descontar === true,
        userId,
      },
      select: paymentFields,
    });
    return NextResponse.json(pago, { status: 201 });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'Este corte ya estaba pagado.' }, { status: 409 });
    }
    console.error('Error al pagar la tarjeta:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
