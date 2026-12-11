import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { requireEmpresa } from '@/lib/session';
import { ROLES_EMPRESA } from '@/lib/plans';
export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f-]{36}$/;

// PATCH { rol?, activo? } — solo usuarios de tu empresa, y nunca tu propia cuenta.
export async function PATCH(req, { params }) {
  const { s, res } = await requireEmpresa((x) => x.perms.usuarios);
  if (res) return res;
  if (!UUID.test(params.id)) return NextResponse.json({ error: 'no encontrado' }, { status: 404 });
  if (params.id === s.user.id) return NextResponse.json({ error: 'No puedes cambiar tu propia cuenta' }, { status: 400 });
  const b = await req.json().catch(() => ({}));
  if (b.rol !== undefined && !ROLES_EMPRESA.includes(b.rol)) return NextResponse.json({ error: 'Rol inválido' }, { status: 400 });
  const rows = await sql`UPDATE usuarios SET rol = COALESCE(${b.rol ?? null}, rol), activo = COALESCE(${typeof b.activo === 'boolean' ? b.activo : null}, activo)
    WHERE id = ${params.id} AND empresa_id = ${s.empresa.id} RETURNING id, email, nombre, rol, activo`;
  if (!rows.length) return NextResponse.json({ error: 'no encontrado' }, { status: 404 });
  return NextResponse.json(rows[0]);
}

// DELETE — revoca una invitación pendiente de tu empresa.
export async function DELETE(_req, { params }) {
  const { s, res } = await requireEmpresa((x) => x.perms.usuarios);
  if (res) return res;
  if (!UUID.test(params.id)) return NextResponse.json({ error: 'no encontrado' }, { status: 404 });
  const rows = await sql`DELETE FROM invitaciones WHERE id = ${params.id} AND empresa_id = ${s.empresa.id} AND usada_en IS NULL RETURNING id`;
  return rows.length ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'no encontrado' }, { status: 404 });
}
