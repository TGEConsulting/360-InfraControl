import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { requireSuper } from '@/lib/session';
import { SECCIONES } from '@/lib/plans';
export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f-]{36}$/;
const secs = (a) => Array.isArray(a) ? [...new Set(a.filter((x) => x in SECCIONES))] : null;

export async function GET(_req, { params }) {
  const { res } = await requireSuper();
  if (res) return res;
  if (!UUID.test(params.id)) return NextResponse.json({ error: 'no encontrada' }, { status: 404 });
  const usuarios = await sql`SELECT id, email, nombre, rol, activo FROM usuarios WHERE empresa_id = ${params.id} ORDER BY created_at`;
  const invitaciones = await sql`SELECT id, email, rol, expira FROM invitaciones WHERE empresa_id = ${params.id} AND usada_en IS NULL AND expira > now() ORDER BY created_at DESC`;
  return NextResponse.json({ usuarios, invitaciones });
}

// PATCH { nombre?, secciones?, plan_id?, activa? }
// - secciones: lista propia de la empresa (se gestiona empresa por empresa).
// - plan_id: aplica ese paquete como plantilla: reemplaza las secciones de ESTA empresa por las del paquete.
export async function PATCH(req, { params }) {
  const { res } = await requireSuper();
  if (res) return res;
  if (!UUID.test(params.id)) return NextResponse.json({ error: 'no encontrada' }, { status: 404 });
  const b = await req.json().catch(() => ({}));
  let planId = null, secciones = secs(b.secciones);
  if (b.plan_id !== undefined) {
    const [p] = await sql`SELECT id, secciones FROM planes WHERE id = ${String(b.plan_id)}`;
    if (!p) return NextResponse.json({ error: 'Paquete inválido' }, { status: 400 });
    planId = p.id; secciones = p.secciones;
  }
  if (secciones && !secciones.length) return NextResponse.json({ error: 'La empresa necesita al menos una sección' }, { status: 400 });
  const nombre = typeof b.nombre === 'string' && b.nombre.trim().length >= 2 ? b.nombre.trim() : null;
  const rows = await sql`UPDATE empresas SET nombre = COALESCE(${nombre}, nombre), plan_id = COALESCE(${planId}, plan_id),
    secciones = COALESCE(${secciones}::text[], secciones), activa = COALESCE(${typeof b.activa === 'boolean' ? b.activa : null}, activa)
    WHERE id = ${params.id} RETURNING id, nombre, plan_id, secciones, activa`;
  return rows.length ? NextResponse.json(rows[0]) : NextResponse.json({ error: 'no encontrada' }, { status: 404 });
}
