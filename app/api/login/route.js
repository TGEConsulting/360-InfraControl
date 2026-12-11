import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { COOKIE, MAX_AGE, createToken } from '@/lib/auth';
import { verifyPassword, DUMMY_HASH } from '@/lib/password';

export const dynamic = 'force-dynamic';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function POST(req) {
  let email = '', password = '';
  try { const b = await req.json(); email = String(b.email ?? '').trim().toLowerCase(); password = String(b.password ?? ''); } catch {}
  const rows = email && process.env.AUTH_SECRET
    ? await sql`SELECT u.id, u.pass_hash, u.rol, u.activo, e.activa FROM usuarios u LEFT JOIN empresas e ON e.id = u.empresa_id WHERE lower(u.email) = ${email}`
    : [];
  const u = rows[0];
  const ok = await verifyPassword(password, u?.pass_hash || DUMMY_HASH); // mismo costo exista o no el correo
  if (!u || !ok || !u.activo || (u.rol !== 'superadmin' && !u.activa)) {
    await sleep(700); // frena la fuerza bruta
    return NextResponse.json({ error: 'Correo o contraseña incorrectos' }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true, destino: u.rol === 'superadmin' ? '/admin' : '/app' });
  res.cookies.set(COOKIE, await createToken(u.id), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: MAX_AGE });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
  res.cookies.set('ic360_empresa', '', { httpOnly: true, path: '/', maxAge: 0 });
  return res;
}
