import { NextResponse } from 'next/server';
import { verifyCredentials } from '@/lib/credentials';
import { clientIp } from '@/lib/rate-limit';

export async function POST(request: Request) {
  const { email, password } = await request.json();

  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
  }

  const result = await verifyCredentials(email, password, clientIp(request.headers.get('x-forwarded-for')));

  if (result.status === 'limited') {
    return NextResponse.json({ error: 'Too many attempts' }, { status: 429 });
  }
  if (result.status === 'invalid') {
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
  }
  const { user } = result;

  // Crea la cookie userId
  const response = NextResponse.json({ message: 'Login successful', userId: user.id });
  response.cookies.set('userId', user.id, {
    httpOnly: true,
    path: '/',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 días
    secure: process.env.NODE_ENV === 'production',
  });

  return response;
}