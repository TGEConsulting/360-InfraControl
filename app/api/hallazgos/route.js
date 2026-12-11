import { NextResponse } from 'next/server';
import sql, { toClient, insertHallazgo } from '@/lib/db';
import { requireEmpresa } from '@/lib/session';
export const dynamic = 'force-dynamic';

export async function GET() {
  const { s, res } = await requireEmpresa();
  if (res) return res;
  const rows = await sql`SELECT * FROM hallazgos WHERE empresa_id = ${s.empresa.id} ORDER BY num`;
  return NextResponse.json(rows.map(toClient));
}

// POST { hallazgo } o { hallazgos: [...] } (importación: requiere la sección "importar")
export async function POST(req) {
  const { s, res } = await requireEmpresa((x) => x.perms.crear);
  if (res) return res;
  const body = await req.json();
  const bulk = Array.isArray(body.hallazgos);
  if (bulk && !s.empresa.secciones.includes('importar')) return NextResponse.json({ error: 'La importación desde Excel no está incluida en tu paquete' }, { status: 403 });
  const list = bulk ? body.hallazgos.slice(0, 1000) : [body.hallazgo];
  const out = [];
  for (const h of list) out.push(await insertHallazgo(s.empresa.id, h));
  return NextResponse.json(out, { status: 201 });
}
