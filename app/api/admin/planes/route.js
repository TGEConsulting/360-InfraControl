import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { requireSuper } from '@/lib/session';
import { SECCIONES } from '@/lib/plans';
export const dynamic = 'force-dynamic';

// PATCH { id, nombre?, secciones? } — cambia el contenido del paquete para todas las empresas que lo usan.
export async function PATCH(req) {
  const { res } = await requireSuper();
  if (res) return res;
  const b = await req.json().catch(() => ({}));
  const secciones = Array.isArray(b.secciones) ? [...new Set(b.secciones.filter((x) => x in SECCIONES))] : null;
  if (secciones && !secciones.length) return NextResponse.json({ error: 'Un paquete necesita al menos una sección' }, { status: 400 });
  const nombre = typeof b.nombre === 'string' && b.nombre.trim() ? b.nombre.trim() : null;
  const rows = await sql`UPDATE planes SET nombre = COALESCE(${nombre}, nombre), secciones = COALESCE(${secciones}::text[], secciones) WHERE id = ${String(b.id ?? '')} RETURNING id, nombre, secciones`;
  return rows.length ? NextResponse.json(rows[0]) : NextResponse.json({ error: 'no encontrado' }, { status: 404 });
}
