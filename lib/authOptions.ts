import { PrismaClient } from '@prisma/client';
import { PrismaAdapter } from '@next-auth/prisma-adapter';
import CredentialsProvider from 'next-auth/providers/credentials';
import { verifyCredentials } from '@/lib/credentials';
import { clientIp } from '@/lib/rate-limit';
import type { AuthOptions } from 'next-auth';
import type { Adapter } from 'next-auth/adapters';

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

const prisma = global.prisma || new PrismaClient();
if (process.env.NODE_ENV !== 'production') global.prisma = prisma;

export const authOptions: AuthOptions = {
  adapter: PrismaAdapter(prisma) as Adapter,
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      // NextAuth envía al navegador el mensaje de cualquier error lanzado aquí: solo se lanzan
      // códigos. `null` llega como "CredentialsSignin", sin decir qué dato falló.
      async authorize(credentials, req) {
        if (!credentials?.email || !credentials?.password) return null;

        const result = await verifyCredentials(
          credentials.email,
          credentials.password,
          clientIp(req.headers?.['x-forwarded-for'])
        ).catch((error) => {
          console.error('Error al verificar credenciales:', error);
          throw new Error('ServerError');
        });

        if (result.status === 'limited') throw new Error('TooManyAttempts');
        return result.status === 'ok' ? result.user : null;
      }
    })
  ],
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60,
  },
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        // @ts-ignore
        session.user.id = token.id;
      }
      return session;
    }
  },
  debug: process.env.NODE_ENV === 'development',
  pages: {
    signIn: '/login',
    error: '/auth/error',
  }
};