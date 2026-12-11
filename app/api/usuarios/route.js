import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { requireEmpresa } from '@/lib/session';
import { createInvitation } from '@/lib/invites';
import { ROLES_EMPRESA } from '@/lib/plans';
export const dynamic = 'force-dynamic';

export async function GET() {
  const { s, res } = await requireEmpresa((x) => x.perms.usuarios);
  if (res) return res;
  const usuarios = await sql`SELECT id, email, nombre, rol, activo, created_at FROM usuarios WHERE empresa_id = ${s.empresa.id} ORDER BY created_at`;
  const invitaciones = await sql`SELECT id, email, rol, expira FROM invitaciones WHERE empresa_id = ${s.empresa.id} AND usada_en IS NULL AND expira > now() ORDER BY created_at DESC`;
  return NextResponse.json({ usuarios, invitaciones });
}

export async function POST(req) {
  const { s, res } = await requireEmpresa((x) => x.perms.usuarios);
  if (res) return res;
  const b = await req.json().catch(() => ({}));
  if (!ROLES_EMPRESA.includes(b.rol)) return NextResponse.json({ error: 'Rol inválido' }, { status: 400 });
  try {
    const link = await createInvitation({ origin: new URL(req.url).origin, email: b.email, rol: b.rol, empresaId: s.empresa.id, creadaPor: s.user.id });
    return NextResponse.json({ link }, { status: 201 });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: e.status || 500 }); }
}
