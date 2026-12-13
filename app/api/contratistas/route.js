import { NextResponse } from 'next/server';
import sql, { toClient } from '@/lib/db';
import { requireEmpresa } from '@/lib/session';
import { calcContratistas } from '@/lib/metrics';
export const dynamic = 'force-dynamic';

// Solo responde si la empresa tiene contratada la sección "contratistas".
export async function GET() {
  const { s, res } = await requireEmpresa(null, 'contratistas');
  if (res) return res;
  const rows = await sql`SELECT * FROM hallazgos WHERE empresa_id = ${s.empresa.id}`;
  return NextResponse.json(calcContratistas(rows.map(toClient)));
}
