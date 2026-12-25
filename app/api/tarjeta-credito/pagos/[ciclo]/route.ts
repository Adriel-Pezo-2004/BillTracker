import { type NextRequest, NextResponse } from 'next/server';
import { paymentId } from '@/lib/pagos';
import { prisma } from '@/lib/prisma';
import { getSessionUserId } from '@/lib/session';

// DELETE - Anular el pago de un corte: el monto vuelve a los ahorros
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ ciclo: string }> }
) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const { ciclo } = await params;
    await prisma.pagoTarjeta.delete({ where: { id: paymentId(userId, ciclo), userId } });
    return NextResponse.json({ message: 'Pago anulado' });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2025') {
      return NextResponse.json({ error: 'Pago no encontrado' }, { status: 404 });
    }
    console.error('Error al anular el pago:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
