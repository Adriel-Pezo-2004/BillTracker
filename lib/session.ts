import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/authOptions';

// Devuelve el id del usuario a partir de la sesión verificada de NextAuth (JWT firmado).
// Nunca usar la cookie `userId` para autorizar: el cliente puede modificarla.
export async function getSessionUserId(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: unknown } | undefined)?.id;

  // Prisma ignora los filtros `undefined`, así que solo se acepta un string no vacío.
  return typeof userId === 'string' && userId ? userId : null;
}
