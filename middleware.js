import { NextResponse } from 'next/server';
import { COOKIE, verifyToken } from '@/lib/auth';

export async function middleware(req) {
  const { pathname } = req.nextUrl;
  if (pathname === '/' || pathname.startsWith('/invitacion/') || pathname.startsWith('/api/invitaciones/') || pathname === '/login' || pathname === '/api/login' || pathname === '/prueba' || pathname === '/api/prueba' || pathname.startsWith('/api/prueba/') || pathname === '/api/planes' || pathname === '/api/stripe/webhook' || pathname.startsWith('/landing/') || ['/icon.svg','/apple-icon.png','/manifest.webmanifest','/icon-192.png','/icon-512.png','/logo.svg','/logo-light.svg'].includes(pathname)) return NextResponse.next();
  if (await verifyToken(req.cookies.get(COOKIE)?.value)) return NextResponse.next();
  if (pathname.startsWith('/api/')) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  return NextResponse.redirect(new URL('/login', req.url));
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
