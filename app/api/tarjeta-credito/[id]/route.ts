import { NextRequest, NextResponse } from 'next/server';
import { isChargePaid, PAID_CHARGE_ERROR } from '@/lib/pagos';
import { prisma } from '@/lib/prisma';
import { getSessionUserId } from '@/lib/session';

// PUT - Actualizar un gasto de tarjeta de crédito
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getSessionUserId();
    
    if (!userId) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const { nombre, gasto, tipo } = await request.json();
    const { id } = await params;

    if (!nombre || gasto === undefined || !tipo) {
      return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 });
    }

    if (await isChargePaid(id, userId)) {
      return NextResponse.json({ error: PAID_CHARGE_ERROR }, { status: 409 });
    }

    // Solo actualiza si el gasto de tarjeta pertenece al usuario
    const gastoTarjetaActualizado = await prisma.tarjetaCredito.update({
      where: { id, userId },
      data: {
        nombre,
        gasto: parseFloat(gasto),
        tipo
      }
    });

    return NextResponse.json(gastoTarjetaActualizado);
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2025') {
      return NextResponse.json({ error: 'Gasto de tarjeta no encontrado' }, { status: 404 });
    }
    console.error('Error al actualizar gasto de tarjeta:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

// DELETE - Eliminar un gasto de tarjeta de crédito
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getSessionUserId();
    
    if (!userId) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const { id } = await params;

    if (await isChargePaid(id, userId)) {
      return NextResponse.json({ error: PAID_CHARGE_ERROR }, { status: 409 });
    }

    // Solo elimina si el gasto de tarjeta pertenece al usuario
    await prisma.tarjetaCredito.delete({
      where: { id, userId }
    });

    return NextResponse.json({ message: 'Gasto de tarjeta eliminado correctamente' });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2025') {
      return NextResponse.json({ error: 'Gasto de tarjeta no encontrado' }, { status: 404 });
    }
    console.error('Error al eliminar gasto de tarjeta:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
