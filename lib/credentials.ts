import bcrypt from 'bcrypt';
import { prisma } from '@/lib/prisma';
import { consumeAttempt, resetAttempts } from '@/lib/rate-limit';

const MAX_PER_EMAIL = 10;
const MAX_PER_IP = 50;

// Hash de una contraseña aleatoria descartada. Se compara contra él cuando el correo no
// existe, para que la respuesta tarde lo mismo que con una cuenta real.
const DUMMY_HASH = '$2b$10$47msvsYsUiZ6fEXUwkOrIudyJY3nQA.flTkN.YAXCDoPYolBf9Nfe';

type Result =
  | { status: 'ok'; user: { id: string; email: string } }
  | { status: 'invalid' }
  | { status: 'limited' };

/** Verifica correo y contraseña sin revelar si el correo está registrado. */
export async function verifyCredentials(email: string, password: string, ip: string | null): Promise<Result> {
  const emailKey = `login:email:${email}`;
  const allowed = await Promise.all([
    consumeAttempt(emailKey, MAX_PER_EMAIL),
    ip ? consumeAttempt(`login:ip:${ip}`, MAX_PER_IP) : true,
  ]);
  if (allowed.includes(false)) return { status: 'limited' };

  const user = await prisma.user.findUnique({ where: { email } });
  const isValid = await bcrypt.compare(password, user?.password || DUMMY_HASH);
  if (!user?.password || !isValid) return { status: 'invalid' };

  await resetAttempts(emailKey);
  return { status: 'ok', user: { id: user.id, email: user.email } };
}
