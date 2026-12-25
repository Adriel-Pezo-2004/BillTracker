import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { db } from './fakePrisma';

const session = vi.hoisted(() => ({ userId: 'ana' as string | null }));
vi.mock('@prisma/client', () => import('./fakePrisma'));
vi.mock('@/lib/session', () => ({ getSessionUserId: async () => session.userId }));

import { GET, POST } from '@/app/api/tarjeta-credito/pagos/route';
import { DELETE as anular } from '@/app/api/tarjeta-credito/pagos/[ciclo]/route';
import { DELETE as eliminar, PUT as editar } from '@/app/api/tarjeta-credito/[id]/route';

const peru = (text: string) => new Date(`${text}-05:00`);
const cargo = (id: string, fecha: string, gasto: number, userId = 'ana') => ({ id, nombre: id, gasto, tipo: 'Otros', fecha: peru(fecha), userId });

const request = (method: string, body?: unknown) =>
  new NextRequest('http://localhost:3000/api', { method, body: body === undefined ? undefined : JSON.stringify(body) });
const read = async (res: Response) => ({ status: res.status, body: await res.json() });

const pagar = async (body: unknown) => read(await POST(request('POST', body)));
const listar = async () => read(await GET());
const anularPago = async (ciclo: string) => read(await anular(request('DELETE'), { params: Promise.resolve({ ciclo }) }));
const cambio = { nombre: 'x', gasto: 1, tipo: 'Otros' };
const editarCargo = async (id: string) => read(await editar(request('PUT', cambio), { params: Promise.resolve({ id }) }));
const eliminarCargo = async (id: string) => read(await eliminar(request('DELETE'), { params: Promise.resolve({ id }) }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: peru('2026-12-25T10:00') });
  session.userId = 'ana';
  db.pagoTarjeta.rows = [];
  db.tarjetaCredito.rows = [
    cargo('viejo', '2026-10-20T10:00', 1000),
    cargo('primero', '2026-11-12T00:00', 0.1),
    cargo('ultimo', '2026-12-11T23:59', 0.2),
    cargo('actual', '2026-12-12T00:00', 70),
    cargo('de-beto', '2026-12-01T10:00', 500, 'beto'),
  ];
});
afterEach(() => vi.useRealTimers());

describe('pagar un corte', () => {
  it('suma en el servidor solo los cargos propios del corte y descuenta de los ahorros', async () => {
    const res = await pagar({ ciclo: '2026-12', monto: 1, userId: 'beto', descontar: false, descontado: false });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ ciclo: '2026-12', monto: 0.3, descontado: true });
    expect(db.pagoTarjeta.rows).toMatchObject([{ id: 'ana:2026-12', userId: 'ana' }]);
  });

  it('no se puede pagar dos veces', async () => {
    const intentos = await Promise.all([pagar({ ciclo: '2026-12' }), pagar({ ciclo: '2026-12' })]);
    expect(intentos.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(db.pagoTarjeta.rows).toHaveLength(1);
  });

  it('rechaza el corte abierto, los vacíos y las claves no válidas', async () => {
    expect((await pagar({ ciclo: '2027-01' })).status).toBe(409);
    expect((await pagar({ ciclo: '2025-01' })).status).toBe(409);
    for (const ciclo of ['2026-13', '', null, { gte: '' }]) expect((await pagar({ ciclo })).status).toBe(400);
    expect(db.pagoTarjeta.rows).toEqual([]);
  });

  it('un corte anterior al botón solo se descuenta si se pide', async () => {
    expect((await pagar({ ciclo: '2026-11' })).body).toMatchObject({ monto: 1000, descontado: false });
    await anularPago('2026-11');
    expect((await pagar({ ciclo: '2026-11', descontar: true })).body).toMatchObject({ monto: 1000, descontado: true });
  });
});

describe('pagos de otra persona', () => {
  it('no se ven ni se anulan, y cada quien paga lo suyo', async () => {
    await pagar({ ciclo: '2026-12' });
    session.userId = 'beto';
    expect((await listar()).body).toEqual([]);
    expect((await anularPago('2026-12')).status).toBe(404);
    expect((await pagar({ ciclo: '2026-12' })).body).toMatchObject({ monto: 500 });
    expect(db.pagoTarjeta.rows).toHaveLength(2);
  });
});

describe('cargos de un corte pagado', () => {
  it('quedan bloqueados hasta anular el pago; los demás no', async () => {
    await pagar({ ciclo: '2026-12' });
    expect((await editarCargo('ultimo')).status).toBe(409);
    expect((await eliminarCargo('primero')).status).toBe(409);
    expect(db.tarjetaCredito.rows).toHaveLength(5);
    expect((await editarCargo('actual')).status).toBe(200);

    expect((await anularPago('2026-12')).status).toBe(200);
    expect((await editarCargo('ultimo')).status).toBe(200);
    expect((await eliminarCargo('primero')).status).toBe(200);
  });

  it('un cargo ajeno sigue respondiendo como inexistente aunque esté pagado', async () => {
    session.userId = 'beto';
    await pagar({ ciclo: '2026-12' });
    session.userId = 'ana';
    expect((await editarCargo('de-beto')).status).toBe(404);
    expect((await eliminarCargo('de-beto')).status).toBe(404);
  });
});
