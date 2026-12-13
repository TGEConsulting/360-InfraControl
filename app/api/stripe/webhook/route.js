import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { getStripe, sincronizarSuscripcion } from '@/lib/stripe';
export const dynamic = 'force-dynamic';

// Eventos que actualizan la suscripción y el paquete de la empresa.
const SUSCRIPCION = new Set([
  'checkout.session.completed', 'checkout.session.async_payment_succeeded',
  'customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted',
  'invoice.paid', 'invoice.payment_failed',
]);
// Eventos de riesgo: se registran para revisarlos en Stripe; no cambian nada en la app.
const RIESGO = new Set(['charge.dispute.created', 'charge.refunded', 'radar.early_fraud_warning.created']);

const idDe = (x) => (typeof x === 'string' ? x : x?.id ?? null);
function suscripcionDe(event) {
  const o = event.data.object;
  if (event.type.startsWith('customer.subscription.')) return o.id;
  if (event.type.startsWith('checkout.session.')) return o.mode === 'subscription' ? idDe(o.subscription) : null;
  if (event.type.startsWith('invoice.')) return idDe(o.parent?.subscription_details?.subscription);
  return null;
}

// Público (sin sesión), pero solo acepta avisos firmados por Stripe con STRIPE_WEBHOOK_SECRET.
export async function POST(req) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: 'Webhook no configurado' }, { status: 503 });
  let stripe, event;
  try {
    stripe = getStripe();
    event = await stripe.webhooks.constructEventAsync(await req.text(), req.headers.get('stripe-signature') || '', secret);
  } catch (e) {
    return NextResponse.json({ error: 'Firma inválida' }, { status: e?.status === 503 ? 503 : 400 });
  }
  if (!SUSCRIPCION.has(event.type) && !RIESGO.has(event.type)) return NextResponse.json({ recibido: true });
  if ((await sql`SELECT 1 FROM stripe_eventos WHERE id = ${event.id}`).length) return NextResponse.json({ recibido: true, repetido: true });

  if (SUSCRIPCION.has(event.type)) {
    // Checkout pagado de forma asíncrona aún no cuenta: se espera a async_payment_succeeded.
    const o = event.data.object;
    const esperar = event.type === 'checkout.session.completed' && o.payment_status === 'unpaid';
    const subId = esperar ? null : suscripcionDe(event);
    if (subId) {
      // Siempre se lee la suscripción actual de Stripe: así no importa el orden en que lleguen los avisos.
      const sub = await stripe.subscriptions.retrieve(subId);
      await sincronizarSuscripcion(sub);
    }
  } else {
    console.warn('[stripe] evento de riesgo para revisar en Stripe:', event.type, event.id);
  }
  await sql`INSERT INTO stripe_eventos (id, tipo) VALUES (${event.id}, ${event.type}) ON CONFLICT (id) DO NOTHING`;
  return NextResponse.json({ recibido: true });
}
