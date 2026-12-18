import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { requireSuper } from '@/lib/session';
import { sinMigracion } from '@/lib/prueba';
export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// PATCH { vence: "AAAA-MM-DD" } → cambia el último día de prueba de la empresa de esa alta (hasta el fin de ese día, hora del centro de México).
export async function PATCH(req, { params }) {
  const { res } = await requireSuper();
  if (res) return res;
  if (!UUID.test(params.id)) return NextResponse.json({ error: 'no encontrada' }, { status: 404 });
  const b = await req.json().catch(() => ({}));
  const vence = String(b.vence ?? '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(vence) || Number.isNaN(Date.parse(vence))) return NextResponse.json({ error: 'Fecha inválida' }, { status: 400 });
  try {
    const rows = await sql`
      WITH nueva AS (SELECT ((${vence}::date + 1)::timestamp AT TIME ZONE 'America/Mexico_City') AS v),
      emp AS (
        UPDATE empresas e SET prueba_vence = nueva.v FROM altas_prueba a, nueva
        WHERE a.id = ${params.id} AND e.id = a.empresa_id RETURNING e.id, e.prueba_vence)
      UPDATE altas_prueba a SET prueba_vence = emp.prueba_vence FROM emp WHERE a.id = ${params.id} RETURNING a.prueba_vence`;
    return rows.length ? NextResponse.json(rows[0]) : NextResponse.json({ error: 'Esta alta no tiene empresa (no verificó su correo o la empresa se borró)' }, { status: 404 });
  } catch (e) {
    if (sinMigracion(e)) return NextResponse.json({ error: 'Falta aplicar la migración de prueba gratis en la base' }, { status: 503 });
    throw e;
  }
}
