import { NextResponse } from 'next/server';
import { COOKIE, MAX_AGE, createToken, safeEqual } from '@/lib/auth';

export const dynamic = 'force-dynamic';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function POST(req) {
  const expected = process.env.APP_PASSWORD;
  let password = '';
  try { password = String((await req.json()).password ?? ''); } catch {}
  if (!expected || !process.env.AUTH_SECRET || !safeEqual(password, expected)) {
    await sleep(800); // frena la fuerza bruta
    return NextResponse.json({ error: 'Contraseña incorrecta' }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, await createToken(), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: MAX_AGE });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
  return res;
}
