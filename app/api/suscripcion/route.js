import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { requireEmpresa } from '@/lib/session';
import { planDeFila } from '@/lib/plans';
import { stripeConfigurado } from '@/lib/stripe';
export const dynamic = 'force-dynamic';

// Estado de la suscripción de la empresa y paquetes disponibles. Solo administradores.
export async function GET() {
  const { s, res } = await requireEmpresa((x) => x.perms.usuarios, null, { aunVencida: true });
  if (res) return res;
  const [e] = await sql`SELECT * FROM empresas WHERE id = ${s.empresa.id}`;
  const planes = (await sql`SELECT * FROM planes ORDER BY orden`).map(planDeFila);
  return NextResponse.json({
    configurado: stripeConfigurado(),
    plan_id: e.plan_id,
    suscripcion: e.suscripcion_estado ? {
      estado: e.suscripcion_estado, intervalo: e.suscripcion_intervalo, vence: e.suscripcion_vence,
      cancela_al_vencer: Boolean(e.suscripcion_cancela_al_vencer),
    } : null,
    puede_administrar: Boolean(e.stripe_customer_id),
    prueba: s.empresa.prueba,
    planes: planes.map(({ id, nombre, secciones, precio_mensual, precio_anual, nota }) => ({ id, nombre, secciones, precio_mensual, precio_anual, nota })),
  });
}
