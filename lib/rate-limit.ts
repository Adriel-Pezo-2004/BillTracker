import { createHash } from 'crypto';
import { prisma } from '@/lib/prisma';

// Límite de intentos por ventana fija. Los contadores viven en MongoDB (colección
// RateLimit) para que funcionen con varias instancias y sobrevivan a reinicios.
const COLLECTION = 'RateLimit';
const WINDOW_MS = 15 * 60 * 1000;

let ttlIndex: Promise<unknown> | undefined;

// MongoDB borra solo los contadores vencidos. Si falla, el límite sigue funcionando.
function ensureTtlIndex() {
  ttlIndex ??= prisma
    .$runCommandRaw({
      createIndexes: COLLECTION,
      indexes: [{ key: { expiresAt: 1 }, name: 'expiresAt_ttl', expireAfterSeconds: 0 }],
    })
    .catch((error) => console.error('No se pudo crear el índice de RateLimit:', error));
  return ttlIndex;
}

// Se guarda un hash para no dejar correos ni IPs en texto plano.
const counterId = (key: string, window: number) =>
  createHash('sha256').update(`${key}|${window}`).digest('hex');

const currentWindow = () => Math.floor(Date.now() / WINDOW_MS);

/** Cuenta un intento y dice si `key` sigue dentro del límite. Es una sola operación atómica. */
export async function consumeAttempt(key: string, limit: number): Promise<boolean> {
  await ensureTtlIndex();
  const window = currentWindow();
  const result = await prisma.$runCommandRaw({
    findAndModify: COLLECTION,
    query: { _id: counterId(key, window) },
    update: {
      $inc: { count: 1 },
      $setOnInsert: { expiresAt: { $date: new Date((window + 1) * WINDOW_MS).toISOString() } },
    },
    upsert: true,
    new: true,
  });
  return (result.value as { count: number }).count <= limit;
}

export async function resetAttempts(key: string) {
  await prisma.$runCommandRaw({
    delete: COLLECTION,
    deletes: [{ q: { _id: counterId(key, currentWindow()) }, limit: 1 }],
  });
}

// En Vercel o detrás de un proxy propio esta cabecera es fiable. Con `next start` expuesto
// directamente el cliente puede falsificarla: por eso el login también limita por correo.
export function clientIp(forwardedFor: string | null | undefined): string | null {
  return forwardedFor?.split(',')[0].trim() || null;
}
