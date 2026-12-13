import { NextResponse } from 'next/server';
import sql, { toClient, insertHallazgo } from '@/lib/db';
import { requireEmpresa, SIN_SECCION } from '@/lib/session';
import { REGLAS, proyectar } from '@/lib/plans';
export const dynamic = 'force-dynamic';

// Solo si la empresa tiene alguna sección que muestre hallazgos; los datos de secciones no contratadas se quitan.
export async function GET() {
  const { s, res } = await requireEmpresa(null, 'verHallazgos');
  if (res) return res;
  const rows = await sql`SELECT * FROM hallazgos WHERE empresa_id = ${s.empresa.id} ORDER BY num`;
  return NextResponse.json(rows.map((r) => proyectar(toClient(r), s.empresa.secciones)));
}

// POST { hallazgo } (requiere Plan o Tickets) o { hallazgos: [...] } (importación: requiere la sección "importar")
export async function POST(req) {
  const { s, res } = await requireEmpresa((x) => x.perms.crear);
  if (res) return res;
  const body = await req.json().catch(() => ({}));
  const bulk = Array.isArray(body.hallazgos);
  if (bulk && !REGLAS.importar(s.empresa.secciones)) return NextResponse.json({ error: 'La importación desde Excel no está incluida en tu paquete' }, { status: 403 });
  if (!bulk && !REGLAS.crearHallazgo(s.empresa.secciones)) return NextResponse.json({ error: SIN_SECCION }, { status: 403 });
  if (!bulk && (!body.hallazgo || typeof body.hallazgo !== 'object')) return NextResponse.json({ error: 'Falta el hallazgo' }, { status: 400 });
  const list = bulk ? body.hallazgos.slice(0, 1000) : [body.hallazgo];
  const out = [];
  for (const h of list) out.push(proyectar(await insertHallazgo(s.empresa.id, h), s.empresa.secciones));
  return NextResponse.json(out, { status: 201 });
}
