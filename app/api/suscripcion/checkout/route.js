import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { requireEmpresa } from '@/lib/session';
import { planDeFila } from '@/lib/plans';
import { getStripe, precioStripe, tasaIva, INTEGRACION, INTERVALOS } from '@/lib/stripe';
export const dynamic = 'force-dynamic';

const VIGENTES = ['active', 'trialing', 'past_due', 'incomplete'];

// POST { plan_id, intervalo: "mensual" | "anual" } → { url } de Stripe Checkout. Solo administradores de la empresa.
export async function POST(req) {
  const { s, res } = await requireEmpresa((x) => x.perms.usuarios, null, { aunVencida: true });
  if (res) return res;
  const b = await req.json().catch(() => ({}));
  if (!INTERVALOS[b.intervalo]) return NextResponse.json({ error: 'Elige pago mensual o anual' }, { status: 400 });
  const [row] = await sql`SELECT * FROM planes WHERE id = ${String(b.plan_id ?? '')}`;
  if (!row) return NextResponse.json({ error: 'Paquete inválido' }, { status: 400 });
  const plan = planDeFila(row);
  try {
    const stripe = getStripe();
    let [e] = await sql`SELECT id, nombre, stripe_customer_id, suscripcion_estado FROM empresas WHERE id = ${s.empresa.id}`;
    if (VIGENTES.includes(e.suscripcion_estado)) return NextResponse.json({ error: 'La empresa ya tiene una suscripción. Usa "Administrar suscripción" para cambiarla.' }, { status: 409 });
    const price = await precioStripe(plan, b.intervalo);
    const iva = await tasaIva();
    let customer = e.stripe_customer_id;
    if (!customer) {
      const c = await stripe.customers.create({ name: e.nombre, email: s.user.email, metadata: { empresa_id: e.id } }, { idempotencyKey: `ic360-cliente-${e.id}` });
      const [u] = await sql`UPDATE empresas SET stripe_customer_id = ${c.id} WHERE id = ${e.id} AND stripe_customer_id IS NULL RETURNING stripe_customer_id`;
      customer = u ? u.stripe_customer_id : (await sql`SELECT stripe_customer_id FROM empresas WHERE id = ${e.id}`)[0].stripe_customer_id;
    }
    const origin = new URL(req.url).origin;
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer,
      client_reference_id: e.id,
      line_items: [{ price, quantity: 1 }],
      // El IVA queda en la suscripción: se suma también en cada renovación y si cambia de paquete en el portal.
      subscription_data: { default_tax_rates: [iva] },
      success_url: `${origin}/app?suscripcion=ok`,
      cancel_url: `${origin}/app?suscripcion=cancelada`,
      integration_identifier: INTEGRACION,
    });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    return NextResponse.json({ error: err.status && err.status < 500 ? err.message : 'No se pudo iniciar el pago: ' + err.message }, { status: err.status || 502 });
  }
}
