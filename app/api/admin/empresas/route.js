import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { requireSuper } from '@/lib/session';
import { createInvitation } from '@/lib/invites';
import { planDeFila } from '@/lib/plans';
export const dynamic = 'force-dynamic';

export async function GET() {
  const { res } = await requireSuper();
  if (res) return res;
  const empresas = await sql`
    SELECT e.*, -- e.* tolera que aún no existan las columnas de suscripción
      (SELECT count(*) FROM usuarios u WHERE u.empresa_id = e.id AND u.activo)::int AS usuarios,
      (SELECT count(*) FROM hallazgos h WHERE h.empresa_id = e.id)::int AS hallazgos
    FROM empresas e ORDER BY e.created_at`;
  const planes = await sql`SELECT p.*, (SELECT count(*) FROM empresas e WHERE e.plan_id = p.id) AS empresas FROM planes p ORDER BY p.orden`;
  return NextResponse.json({ empresas, planes: planes.map(planDeFila) });
}

// POST { nombre, plan_id, adminEmail? } → crea la empresa con las secciones de ese paquete (plantilla inicial) y devuelve el enlace de invitación de su primer administrador.
export async function POST(req) {
  const { s, res } = await requireSuper();
  if (res) return res;
  const b = await req.json().catch(() => ({}));
  const nombre = String(b.nombre ?? '').trim();
  if (nombre.length < 2) return NextResponse.json({ error: 'Escribe el nombre de la empresa' }, { status: 400 });
  const [pl] = await sql`SELECT id, secciones FROM planes WHERE id = ${b.plan_id ?? ''}`;
  if (!pl) return NextResponse.json({ error: 'Paquete inválido' }, { status: 400 });
  const [emp] = await sql`INSERT INTO empresas (nombre, plan_id, secciones) VALUES (${nombre}, ${pl.id}, ${pl.secciones}) RETURNING id, nombre`;
  try {
    const link = await createInvitation({ origin: new URL(req.url).origin, email: b.adminEmail, rol: 'admin', empresaId: emp.id, creadaPor: s.user.id });
    return NextResponse.json({ empresa: emp, link }, { status: 201 });
  } catch (e) { return NextResponse.json({ empresa: emp, error: e.message }, { status: e.status || 500 }); }
}
