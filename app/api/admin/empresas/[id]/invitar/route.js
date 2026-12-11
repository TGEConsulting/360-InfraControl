import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { requireSuper } from '@/lib/session';
import { createInvitation } from '@/lib/invites';
import { ROLES_EMPRESA } from '@/lib/plans';
export const dynamic = 'force-dynamic';

export async function POST(req, { params }) {
  const { s, res } = await requireSuper();
  if (res) return res;
  const b = await req.json().catch(() => ({}));
  if (!ROLES_EMPRESA.includes(b.rol)) return NextResponse.json({ error: 'Rol inválido' }, { status: 400 });
  if (!/^[0-9a-f-]{36}$/.test(params.id) || !(await sql`SELECT 1 FROM empresas WHERE id = ${params.id}`).length) return NextResponse.json({ error: 'no encontrada' }, { status: 404 });
  try {
    const link = await createInvitation({ origin: new URL(req.url).origin, email: b.email, rol: b.rol, empresaId: params.id, creadaPor: s.user.id });
    return NextResponse.json({ link }, { status: 201 });
  } catch (e) { return NextResponse.json({ error: e.message }, { status: e.status || 500 }); }
}
