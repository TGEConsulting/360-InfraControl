import { NextResponse } from 'next/server';
import sql, { toClient } from '@/lib/db';
import { requireEmpresa } from '@/lib/session';
import { calcIndicadores } from '@/lib/metrics';
export const dynamic = 'force-dynamic';

// Solo responde si la empresa tiene contratada la sección "indicadores".
export async function GET() {
  const { s, res } = await requireEmpresa(null, 'indicadores');
  if (res) return res;
  const rows = await sql`SELECT * FROM hallazgos WHERE empresa_id = ${s.empresa.id}`;
  return NextResponse.json(calcIndicadores(rows.map(toClient)));
}
