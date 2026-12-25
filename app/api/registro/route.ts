import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { clientIp, consumeAttempt } from '@/lib/rate-limit';

const prisma = new PrismaClient();

const MAX_PER_IP = 10;

export async function POST(request: Request) {
  const { email, password } = await request.json();

  if (!email || !password) {
    return NextResponse.json({ error: 'Email y contraseña requeridos' }, { status: 400 });
  }

  // Esta ruta tiene que decir si un correo ya existe: el límite evita usarla para buscar cuentas
  const ip = clientIp(request.headers.get('x-forwarded-for'));
  if (ip && !(await consumeAttempt(`registro:ip:${ip}`, MAX_PER_IP))) {
    return NextResponse.json({ error: 'Demasiados intentos. Espera 15 minutos e intenta de nuevo.' }, { status: 429 });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: 'El email ya está registrado' }, { status: 400 });
  }

  const hashed = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      email,
      password: hashed,
      ahorro: 0,
    },
  });

  return NextResponse.json({ id: user.id, email: user.email });
}