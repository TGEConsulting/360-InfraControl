import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { requireSuper } from '@/lib/session';
import { leerConfig, sinMigracion, SUSCRIPCION_VIGENTE } from '@/lib/prueba';
import { correoConfigurado } from '@/lib/correo';
export const dynamic = 'force-dynamic';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const ESTADOS = ['sin_verificar', 'en_prueba', 'vencida', 'pagando', 'sin_empresa'];
const LIMITE = 1000;

// Estado de cada alta, a partir del registro y de la empresa que creó.
function estadoDe(a) {
  if (!a.correo_verificado_en) return 'sin_verificar';
  if (!a.empresa_existe) return 'sin_empresa';
  if (a.convertida_en || SUSCRIPCION_VIGENTE.includes(a.suscripcion_estado)) return 'pagando';
  if (!a.empresa_prueba_vence) return 'pagando'; // el superadmin le quitó el límite de prueba
  return new Date(a.empresa_prueba_vence) > new Date() ? 'en_prueba' : 'vencida';
}

// GET ?q=&estado=&desde=AAAA-MM-DD&hasta=AAAA-MM-DD → altas de prueba (más recientes primero), resumen por estado y ajustes.
// Las fechas se toman en hora del centro de México.
export async function GET(req) {
  const { res } = await requireSuper();
  if (res) return res;
  const u = new URL(req.url).searchParams;
  const q = (u.get('q') || '').trim().slice(0, 100);
  const like = q ? '%' + q.replace(/[\\%_]/g, (c) => '\\' + c) + '%' : null;
  const desde = FECHA.test(u.get('desde') || '') ? u.get('desde') : null;
  const hasta = FECHA.test(u.get('hasta') || '') ? u.get('hasta') : null;
  const estado = ESTADOS.includes(u.get('estado')) ? u.get('estado') : null;
  try {
    const config = await leerConfig();
    if (!config) return NextResponse.json({ migracion: false, correo_configurado: correoConfigurado() });
    const filas = await sql`
      SELECT a.id, a.empresa_nombre, a.nombre, a.email, a.telefono, a.created_at, a.correo_verificado_en,
             a.prueba_dias, a.prueba_vence, a.convertida_en, a.empresa_id, a.codigos_enviados,
             e.id IS NOT NULL AS empresa_existe, e.activa AS empresa_activa, e.prueba_vence AS empresa_prueba_vence,
             to_jsonb(e)->>'suscripcion_estado' AS suscripcion_estado, p.nombre AS plan
      FROM altas_prueba a LEFT JOIN empresas e ON e.id = a.empresa_id LEFT JOIN planes p ON p.id = e.plan_id
      WHERE (${like}::text IS NULL OR a.empresa_nombre ILIKE ${like} OR a.nombre ILIKE ${like} OR a.email ILIKE ${like} OR a.telefono ILIKE ${like})
        AND (${desde}::date IS NULL OR a.created_at >= (${desde}::date)::timestamp AT TIME ZONE 'America/Mexico_City')
        AND (${hasta}::date IS NULL OR a.created_at <  (${hasta}::date + 1)::timestamp AT TIME ZONE 'America/Mexico_City')
      ORDER BY a.created_at DESC LIMIT ${LIMITE + 1}`;
    const todas = filas.slice(0, LIMITE).map((a) => ({ ...a, estado: estadoDe(a) }));
    const resumen = Object.fromEntries(ESTADOS.map((k) => [k, todas.filter((a) => a.estado === k).length]));
    const altas = (estado ? todas.filter((a) => a.estado === estado) : todas)
      .map(({ empresa_existe, codigos_enviados, ...a }) => ({ ...a, empresa_existe }));
    const planes = await sql`SELECT id, nombre FROM planes ORDER BY orden`;
    return NextResponse.json({
      migracion: true, correo_configurado: correoConfigurado(), config, planes,
      total: todas.length, recortado: filas.length > LIMITE, resumen, altas,
    });
  } catch (e) {
    if (sinMigracion(e)) return NextResponse.json({ migracion: false, correo_configurado: correoConfigurado() });
    throw e;
  }
}

// PATCH { dias?, plan_id?, alta_abierta? } → ajustes de la prueba. Los días nuevos aplican a las altas que se verifiquen desde ahora.
export async function PATCH(req) {
  const { s, res } = await requireSuper();
  if (res) return res;
  const b = await req.json().catch(() => ({}));
  let dias = null;
  if (b.dias !== undefined) {
    dias = Number(b.dias);
    if (!Number.isInteger(dias) || dias < 1 || dias > 365) return NextResponse.json({ error: 'Los días de prueba van de 1 a 365' }, { status: 400 });
  }
  let planId = null;
  if (b.plan_id !== undefined) {
    const [p] = await sql`SELECT id FROM planes WHERE id = ${String(b.plan_id)}`;
    if (!p) return NextResponse.json({ error: 'Paquete inválido' }, { status: 400 });
    planId = p.id;
  }
  const abierta = typeof b.alta_abierta === 'boolean' ? b.alta_abierta : null;
  try {
    const [c] = await sql`UPDATE config_prueba SET dias = COALESCE(${dias}::int, dias), plan_id = COALESCE(${planId}::text, plan_id),
        alta_abierta = COALESCE(${abierta}::boolean, alta_abierta), actualizado_en = now(), actualizado_por = ${s.user.id}
      WHERE id RETURNING dias, plan_id, alta_abierta`;
    return c ? NextResponse.json(c) : NextResponse.json({ error: 'Falta aplicar la migración de prueba gratis' }, { status: 503 });
  } catch (e) {
    if (sinMigracion(e)) return NextResponse.json({ error: 'Falta aplicar la migración de prueba gratis en la base' }, { status: 503 });
    throw e;
  }
}
