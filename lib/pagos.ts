import { cycleKey } from '@/lib/ciclo';
import { prisma } from '@/lib/prisma';
import { statementOf } from '@/lib/tarjeta';

/** El _id es único en MongoDB: impide pagar dos veces el mismo corte. */
export const paymentId = (userId: string, ciclo: string) => `${userId}:${ciclo}`;

// Lo que ve el cliente de un pago
export const paymentFields = { ciclo: true, monto: true, descontado: true, fecha: true } as const;

/** Un cargo de un corte pagado no se toca: el pago dejaría de cuadrar con su total. */
export async function isChargePaid(id: string, userId: string) {
  const charge = await prisma.tarjetaCredito.findFirst({ where: { id, userId }, select: { fecha: true } });
  if (!charge) return false;
  const ciclo = cycleKey(statementOf(charge.fecha));
  return (await prisma.pagoTarjeta.findFirst({ where: { id: paymentId(userId, ciclo), userId } })) !== null;
}

export const PAID_CHARGE_ERROR = 'Este cargo ya está pagado. Anula el pago del corte para cambiarlo.';
