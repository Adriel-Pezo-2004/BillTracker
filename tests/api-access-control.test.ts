import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NextApiRequest, NextApiResponse } from 'next';
import { NextRequest } from 'next/server';
import type { AuthOptions } from 'next-auth';
import { encode } from 'next-auth/jwt';
import { db } from './fakePrisma';

const { SECRET, request } = vi.hoisted(() => {
  const SECRET = 'test-secret';
  process.env.NEXTAUTH_SECRET = SECRET;
  process.env.NEXTAUTH_URL = 'http://localhost:3000';
  return { SECRET, request: { cookies: {} as Record<string, string> } };
});

vi.mock('@prisma/client', () => import('./fakePrisma'));

// Se usa el getServerSession real (verifica el JWT). Solo se sustituye la lectura de
// cookies desde `next/headers`, que no existe fuera del servidor de Next.
vi.mock('next-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next-auth')>();
  return {
    ...actual,
    getServerSession: (options: AuthOptions) =>
      actual.getServerSession(
        { cookies: request.cookies, headers: {} } as unknown as NextApiRequest,
        { getHeader() {}, setHeader() {} } as unknown as NextApiResponse,
        options,
      ),
  };
});

import * as dashboard from '@/app/api/dashboard/route';
import * as gastos from '@/app/api/gastos/route';
import * as gastosId from '@/app/api/gastos/[id]/route';
import * as ingresos from '@/app/api/ingresos/route';
import * as ingresosId from '@/app/api/ingresos/[id]/route';
import * as tarjeta from '@/app/api/tarjeta-credito/route';
import * as tarjetaId from '@/app/api/tarjeta-credito/[id]/route';
import * as pagos from '@/app/api/tarjeta-credito/pagos/route';
import * as pagosCiclo from '@/app/api/tarjeta-credito/pagos/[ciclo]/route';

type Handler = (request: NextRequest, context: { params: Promise<{ id: string; ciclo: string }> }) => Promise<Response>;
type Handlers = Partial<Record<'GET' | 'POST' | 'PUT' | 'DELETE', Handler>>;

const ANA = 'user-ana';
const BETO = 'user-beto';
const FECHA = new Date('2025-01-15T12:00:00.000Z');

const resources = [
  { path: 'gastos', model: db.gastos, amount: 'gasto', list: gastos as Handlers, byId: gastosId as Handlers, created: 200 },
  { path: 'ingresos', model: db.ingresos, amount: 'ingresos', list: ingresos as Handlers, byId: ingresosId as Handlers, created: 200 },
  { path: 'tarjeta-credito', model: db.tarjetaCredito, amount: 'gasto', list: tarjeta as Handlers, byId: tarjetaId as Handlers, created: 201 },
];

const endpoints = [
  { name: 'GET /dashboard', handler: dashboard.GET as Handler, method: 'GET' },
  { name: 'GET /tarjeta-credito/pagos', handler: pagos.GET as Handler, method: 'GET' },
  { name: 'POST /tarjeta-credito/pagos', handler: pagos.POST as Handler, method: 'POST' },
  { name: 'DELETE /tarjeta-credito/pagos/[ciclo]', handler: pagosCiclo.DELETE as Handler, method: 'DELETE' },
  ...resources.flatMap(({ path, list, byId }) => [
    ...Object.entries(list).map(([method, handler]) => ({ name: `${method} /${path}`, handler, method })),
    ...Object.entries(byId).map(([method, handler]) => ({ name: `${method} /${path}/[id]`, handler, method })),
  ]),
];

async function loginAs(userId: string, secret = SECRET) {
  request.cookies['next-auth.session-token'] = await encode({
    token: { id: userId, email: `${userId}@example.com` },
    secret,
  });
}

async function call(handler: Handler | undefined, method: string, { id = '', body }: { id?: string; body?: unknown } = {}) {
  const cookie = Object.entries(request.cookies).map(([name, value]) => `${name}=${value}`).join('; ');
  const req = new NextRequest(`http://localhost:3000/api/recurso/${id}`, {
    method,
    headers: { cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const res = await handler!(req, { params: Promise.resolve({ id, ciclo: id }) });
  return { status: res.status, body: await res.json() };
}

const snapshot = () => structuredClone(resources.map(({ model }) => model.rows));

beforeEach(() => {
  request.cookies = {};
  db.user.rows = [{ id: ANA }, { id: BETO }];
  db.pagoTarjeta.rows = [];
  for (const { model, amount } of resources) {
    model.rows = [
      { id: 'rec-ana', nombre: 'De Ana', [amount]: 10, tipo: 'a', fecha: FECHA, userId: ANA },
      { id: 'rec-beto', nombre: 'De Beto', [amount]: 20, tipo: 'b', fecha: FECHA, userId: BETO },
    ];
  }
});

describe('sin sesión verificada', () => {
  it('cubre todos los handlers', () => {
    expect(endpoints).toHaveLength(18);
  });

  describe.each(endpoints)('$name', ({ handler, method }) => {
    const options = {
      id: 'rec-ana',
      body: method === 'GET' || method === 'DELETE' ? undefined : { nombre: 'x', gasto: 1, ingresos: 1, tipo: 'x' },
    };

    it.each([
      ['sin cookies', async () => {}],
      ['con cookie userId falsificada', async () => { request.cookies.userId = ANA; }],
      ['con JWT firmado con otro secreto', () => loginAs(ANA, 'otro-secreto')],
    ])('responde 401 %s', async (_case, arrange) => {
      await arrange();
      const before = snapshot();

      const res = await call(handler, method, options);

      expect(res.status).toBe(401);
      expect(Object.keys(res.body)).toEqual(['error']);
      expect(snapshot()).toEqual(before);
    });
  });
});

describe('GET /dashboard', () => {
  it('solo incluye los registros del usuario de la sesión', async () => {
    await loginAs(ANA);
    request.cookies.userId = BETO; // la cookie no debe influir

    const res = await call(dashboard.GET as Handler, 'GET');

    const base = { id: 'rec-ana', nombre: 'De Ana', monto: 10, tipo: 'a', createdAt: FECHA.toISOString() };
    expect(res).toEqual({ status: 200, body: { ingresos: [base], gastos: [base], tarjeta: [base], pagos: [] } });
  });
});

describe.each(resources)('/$path', ({ model, amount, list, byId, created }) => {
  const row = (id: string) => model.rows.find((r) => r.id === id);
  const valid = { nombre: 'Nuevo', [amount]: 99, tipo: 'z' };
  // Intentos de cambiar el propietario o la identidad del registro desde el body
  const injections = [
    { userId: BETO },
    { usuario: { connect: { id: BETO } } },
    { id: 'rec-elegido' },
  ];

  beforeEach(async () => {
    await loginAs(ANA);
    request.cookies.userId = BETO; // la cookie no debe influir
  });

  it('lista solo los registros propios', async () => {
    const res = await call(list.GET, 'GET');
    expect(res.status).toBe(200);
    expect(res.body.map((r: { id: string }) => r.id)).toEqual(['rec-ana']);
  });

  it('crea un registro para el usuario de la sesión', async () => {
    const res = await call(list.POST, 'POST', { body: valid });
    expect(res.status).toBe(created);
    expect(res.body).toMatchObject({ ...valid, userId: ANA });
    expect(row(res.body.id)).toMatchObject({ ...valid, userId: ANA });
  });

  it.each(injections)('al crear ignora %j', async (injection) => {
    const res = await call(list.POST, 'POST', { body: { ...valid, ...injection } });
    expect(res.status).toBe(created);
    expect(row(res.body.id)).toMatchObject({ ...valid, userId: ANA });
    expect(row('rec-elegido')).toBeUndefined();
  });

  it('edita y elimina un registro propio', async () => {
    const updated = await call(byId.PUT, 'PUT', { id: 'rec-ana', body: valid });
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({ id: 'rec-ana', ...valid, userId: ANA, fecha: FECHA.toISOString() });

    const deleted = await call(byId.DELETE, 'DELETE', { id: 'rec-ana' });
    expect(deleted.status).toBe(200);
    expect(row('rec-ana')).toBeUndefined();
    expect(row('rec-beto')).toBeDefined();
  });

  it.each(injections)('al editar ignora %j', async (injection) => {
    const res = await call(byId.PUT, 'PUT', { id: 'rec-ana', body: { ...valid, ...injection } });
    expect(res.status).toBe(200);
    expect(row('rec-ana')).toMatchObject({ ...valid, userId: ANA });
  });

  it.each(['PUT', 'DELETE'] as const)('%s ajeno responde igual que uno inexistente y no modifica nada', async (method) => {
    const body = method === 'PUT' ? valid : undefined;
    const before = snapshot();

    const foreign = await call(byId[method], method, { id: 'rec-beto', body });
    const missing = await call(byId[method], method, { id: 'no-existe', body });

    expect(foreign.status).toBe(404);
    expect(foreign).toEqual(missing);
    expect(snapshot()).toEqual(before);
  });

  // tarjeta-credito/[id] no expone GET
  it.runIf(byId.GET)('GET por id devuelve el propio y oculta el ajeno', async () => {
    const own = await call(byId.GET, 'GET', { id: 'rec-ana' });
    expect(own.status).toBe(200);
    expect(own.body).toMatchObject({ id: 'rec-ana', userId: ANA });

    const foreign = await call(byId.GET, 'GET', { id: 'rec-beto' });
    const missing = await call(byId.GET, 'GET', { id: 'no-existe' });
    expect(foreign.status).toBe(404);
    expect(foreign).toEqual(missing);
  });
});

describe.each(resources.slice(0, 2))('/$path campos opcionales', ({ model, amount, list, byId }) => {
  beforeEach(() => loginAs(ANA));

  it('conserva la edición parcial y la fecha enviada por el cliente', async () => {
    const fecha = '2024-12-01T00:00:00.000Z';
    const createdRes = await call(list.POST, 'POST', { body: { nombre: 'n', [amount]: 5, tipo: 't', fecha } });
    expect(createdRes.body.fecha).toBe(fecha);

    await call(byId.PUT, 'PUT', { id: 'rec-ana', body: { nombre: 'Solo nombre' } });
    expect(model.rows[0]).toMatchObject({ nombre: 'Solo nombre', [amount]: 10, tipo: 'a', userId: ANA });
  });
});
