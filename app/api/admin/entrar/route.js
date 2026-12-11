import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { requireSuper, EMPRESA_COOKIE } from '@/lib/session';
export const dynamic = 'force-dynamic';

const opts = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/' };

// POST { empresa_id } — el superadmin entra a trabajar en esa empresa.
export async function POST(req) {
  const { res } = await requireSuper();
  if (res) return res;
  const b = await req.json().catch(() => ({}));
  const id = String(b.empresa_id ?? '');
  if (!/^[0-9a-f-]{36}$/.test(id) || !(await sql`SELECT 1 FROM empresas WHERE id = ${id}`).length) return NextResponse.json({ error: 'Empresa no encontrada' }, { status: 404 });
  const r = NextResponse.json({ ok: true });
  r.cookies.set(EMPRESA_COOKIE, id, { ...opts, maxAge: 60 * 60 * 24 * 7 });
  return r;
}

// DELETE — sale de la empresa y vuelve al panel.
export async function DELETE() {
  const { res } = await requireSuper();
  if (res) return res;
  const r = NextResponse.json({ ok: true });
  r.cookies.set(EMPRESA_COOKIE, '', { ...opts, maxAge: 0 });
  return r;
}
