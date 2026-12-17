import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { requireSuper } from '@/lib/session';
import { limpiarSecciones, leerPrecio, planDeFila } from '@/lib/plans';
export const dynamic = 'force-dynamic';

const bad = (error) => NextResponse.json({ error }, { status: 400 });

// PATCH { nombre?, secciones?, precio_mensual?, precio_anual?, nota?, aplicar_a_empresas? } — solo el superadmin.
// - Precios: número ≥ 0 en pesos, o null/"" para "Precio por definir".
// - secciones: las del paquete. Con aplicar_a_empresas=true también reemplaza las secciones de todas las empresas con este paquete.
export async function PATCH(req, { params }) {
  const { s, res } = await requireSuper();
  if (res) return res;
  const b = await req.json().catch(() => ({}));
  const [actual] = await sql`SELECT id FROM planes WHERE id = ${String(params.id)}`;
  if (!actual) return NextResponse.json({ error: 'Paquete no encontrado' }, { status: 404 });

  let nombre = null, secciones = null, nota = null, mensual, anual;
  if (b.nombre !== undefined) {
    nombre = String(b.nombre).trim();
    if (nombre.length < 2 || nombre.length > 60) return bad('El nombre del paquete debe tener entre 2 y 60 caracteres');
  }
  if (b.secciones !== undefined) {
    secciones = limpiarSecciones(b.secciones);
    if (!secciones || !secciones.length) return bad('El paquete necesita al menos una sección');
  }
  if (b.nota !== undefined) {
    nota = String(b.nota ?? '').trim();
    if (nota.length > 300) return bad('La nota admite hasta 300 caracteres');
  }
  if (b.precio_mensual !== undefined) { mensual = leerPrecio(b.precio_mensual); if (!mensual.ok) return bad('Precio mensual inválido'); }
  if (b.precio_anual !== undefined) { anual = leerPrecio(b.precio_anual); if (!anual.ok) return bad('Precio anual inválido'); }
  if (b.aplicar_a_empresas && !secciones) return bad('Para aplicar a las empresas, envía las secciones del paquete');

  // Precio: "no enviado" conserva el actual; null lo deja "por definir".
  const update = sql`UPDATE planes SET
      nombre = COALESCE(${nombre}, nombre),
      secciones = COALESCE(${secciones}::text[], secciones),
      nota = COALESCE(${nota}, nota),
      precio_mensual = CASE WHEN ${mensual !== undefined}::boolean THEN ${mensual?.valor ?? null}::numeric ELSE precio_mensual END,
      precio_anual = CASE WHEN ${anual !== undefined}::boolean THEN ${anual?.valor ?? null}::numeric ELSE precio_anual END,
      actualizado_en = now(), actualizado_por = ${s.user.id}
    WHERE id = ${actual.id}
    RETURNING *, (SELECT count(*) FROM empresas e WHERE e.plan_id = planes.id) AS empresas`;
  try {
    let plan, aplicadas = 0;
    if (b.aplicar_a_empresas) {
      const [u, e] = await sql.transaction([update, sql`UPDATE empresas SET secciones = ${secciones}::text[] WHERE plan_id = ${actual.id} RETURNING id`]);
      plan = u[0]; aplicadas = e.length;
    } else {
      [plan] = await update;
    }
    return NextResponse.json({ plan: planDeFila(plan), aplicadas });
  } catch (e) {
    if (e?.code === '42703') return NextResponse.json({ error: 'Falta aplicar la migración de precios en la base (db/migrations)' }, { status: 503 });
    throw e;
  }
}
