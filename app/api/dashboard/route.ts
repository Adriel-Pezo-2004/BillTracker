import { NextResponse } from 'next/server';
import { paymentFields } from '@/lib/pagos';
import { prisma } from '@/lib/prisma';
import { getSessionUserId } from '@/lib/session';

export async function GET() {
  try {
    const userId = await getSessionUserId();

    if (!userId) {
      return NextResponse.json({ error: 'Usuario no autenticado' }, { status: 401 });
    }

    const [ingresosRaw, gastosRaw, tarjetaRaw, pagos] = await Promise.all([
      prisma.ingresos.findMany({ where: { userId } }),
      prisma.gastos.findMany({ where: { userId } }),
      prisma.tarjetaCredito.findMany({ where: { userId } }),
      prisma.pagoTarjeta.findMany({ where: { userId }, select: paymentFields }),
    ]);

    // Mapea los campos para que coincidan con lo que espera el frontend
    const ingresos = ingresosRaw.map(i => ({
      id: i.id,
      nombre: i.nombre,
      monto: i.ingresos, // <-- aquí
      tipo: i.tipo,
      createdAt: i.fecha ? new Date(i.fecha).toISOString() : null, // <-- aquí
    }));

    const gastos = gastosRaw.map(g => ({
      id: g.id,
      nombre: g.nombre,
      monto: g.gasto, // <-- aquí
      tipo: g.tipo,
      createdAt: g.fecha ? new Date(g.fecha).toISOString() : null, // <-- aquí
    }));

    const tarjeta = tarjetaRaw.map(t => ({
      id: t.id,
      nombre: t.nombre,
      monto: t.gasto,
      tipo: t.tipo,
      createdAt: t.fecha ? new Date(t.fecha).toISOString() : null,
    }));

    return NextResponse.json({ ingresos, gastos, tarjeta, pagos });
  } catch (error) {
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
