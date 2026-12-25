import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import bcrypt from 'bcrypt';
import type { CredentialsConfig } from 'next-auth/providers/credentials';
import { counters, db } from './fakePrisma';

vi.mock('@prisma/client', () => import('./fakePrisma'));

import { authOptions } from '@/lib/authOptions';
import { POST as loginRoute } from '@/app/api/login/route';
import { POST as registroRoute } from '@/app/api/registro/route';

const EMAIL = 'ana@example.com';
const PASSWORD = 'correcta';

const { authorize } = (authOptions.providers[0] as unknown as { options: CredentialsConfig }).options;

const signIn = async (email: string, password: string, ip = '10.0.0.1') =>
  authorize({ email, password }, { headers: { 'x-forwarded-for': ip }, body: {}, query: {}, method: 'POST' });

async function post(route: (request: Request) => Promise<Response>, body: unknown, ip = '10.0.0.1') {
  const res = await route(
    new Request('http://localhost:3000/api', {
      method: 'POST',
      headers: { 'x-forwarded-for': ip },
      body: JSON.stringify(body),
    }),
  );
  return { status: res.status, body: await res.json() };
}

beforeEach(() => {
  counters.clear();
  db.user.rows = [{ id: 'user-ana', email: EMAIL, password: bcrypt.hashSync(PASSWORD, 4) }];
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('login con NextAuth', () => {
  it('acepta las credenciales correctas', async () => {
    expect(await signIn(EMAIL, PASSWORD)).toEqual({ id: 'user-ana', email: EMAIL });
  });

  it('responde igual con un correo no registrado que con una contraseña incorrecta', async () => {
    const compare = vi.spyOn(bcrypt, 'compare');
    expect(await signIn(EMAIL, 'mala')).toBeNull();
    expect(await signIn('nadie@example.com', 'mala')).toBeNull();
    // También se compara un hash cuando el correo no existe, para no delatarlo por el tiempo
    expect(compare).toHaveBeenCalledTimes(2);
  });

  it('no envía detalles internos si falla la base de datos', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(db, '$runCommandRaw').mockRejectedValue(new Error('Environment variable not found: DATABASE_URL'));
    await expect(signIn(EMAIL, PASSWORD)).rejects.toThrow(/^ServerError$/);
  });

  it.each([EMAIL, 'nadie@example.com'])('bloquea %s tras 10 fallos, aunque cambie la IP', async (email) => {
    for (let i = 0; i < 10; i++) expect(await signIn(email, 'mala', `10.0.1.${i}`)).toBeNull();
    await expect(signIn(email, PASSWORD, '10.0.2.1')).rejects.toThrow(/^TooManyAttempts$/);
  });

  it('vuelve a permitir el acceso en la siguiente ventana', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    for (let i = 0; i < 11; i++) await signIn(EMAIL, 'mala').catch(() => {});
    vi.advanceTimersByTime(15 * 60 * 1000);
    expect(await signIn(EMAIL, PASSWORD)).not.toBeNull();
  });

  it('un acceso correcto reinicia el contador del correo', async () => {
    for (let round = 0; round < 3; round++) {
      for (let i = 0; i < 9; i++) expect(await signIn(EMAIL, 'mala')).toBeNull();
      expect(await signIn(EMAIL, PASSWORD)).not.toBeNull();
    }
  });

  it('bloquea una IP que prueba muchos correos, sin afectar a otras', async () => {
    for (let i = 0; i < 50; i++) await signIn(`n${i}@example.com`, 'mala');
    await expect(signIn(EMAIL, PASSWORD)).rejects.toThrow(/^TooManyAttempts$/);
    expect(await signIn(EMAIL, PASSWORD, '10.0.0.2')).not.toBeNull();
  });
});

describe('POST /api/login', () => {
  it('comparte la verificación y el límite con NextAuth', async () => {
    expect((await post(loginRoute, { email: EMAIL, password: PASSWORD })).status).toBe(200);

    const wrong = await post(loginRoute, { email: EMAIL, password: 'mala' });
    expect(wrong.status).toBe(401);
    expect(await post(loginRoute, { email: 'nadie@example.com', password: 'mala' })).toEqual(wrong);

    for (let i = 0; i < 9; i++) await signIn(EMAIL, 'mala');
    expect((await post(loginRoute, { email: EMAIL, password: PASSWORD })).status).toBe(429);
  });

  it('rechaza valores que no son texto', async () => {
    expect((await post(loginRoute, { email: { contains: '@' }, password: 'x' })).status).toBe(400);
  });
});

describe('POST /api/registro', () => {
  it('limita los intentos por IP', async () => {
    const intento = { email: EMAIL, password: 'x' };
    for (let i = 0; i < 10; i++) expect((await post(registroRoute, intento)).status).toBe(400);
    expect((await post(registroRoute, intento)).status).toBe(429);
    expect((await post(registroRoute, { email: 'beto@example.com', password: 'x' }, '10.0.0.2')).status).toBe(200);
  });
});
