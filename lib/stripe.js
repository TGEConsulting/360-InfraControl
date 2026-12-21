// Cobro de suscripciones con Stripe. Solo servidor.
// Llaves en variables de entorno: STRIPE_SECRET_KEY (llave restringida de prueba) y STRIPE_WEBHOOK_SECRET.
// Mientras STRIPE_MODO_REAL no valga "si", cualquier llave de modo real se rechaza: solo se cobra en modo de prueba.
import Stripe from 'stripe';
import sql from '@/lib/db';

let cliente = null;
export function stripeConfigurado() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}
export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw Object.assign(new Error('El cobro con Stripe aún no está configurado'), { status: 503 });
  if (/^(sk|rk)_live_/.test(key) && process.env.STRIPE_MODO_REAL !== 'si') {
    throw Object.assign(new Error('Stripe tiene una llave de modo real y el cobro real no está habilitado'), { status: 503 });
  }
  if (!cliente) cliente = new Stripe(key, { appInfo: { name: 'InfraControl 360' } });
  return cliente;
}

// Etiqueta fija para identificar estas sesiones en el panel de Stripe.
export const INTEGRACION = 'ic360_suscripcion_qkvwmtrz';
export const INTERVALOS = { mensual: { interval: 'month', campo: 'precio_mensual' }, anual: { interval: 'year', campo: 'precio_anual' } };
export const productoDe = (planId) => `ic360_${planId}`; // Un Product de Stripe por paquete, con id fijo.
export const planDeProducto = (productId) => (typeof productId === 'string' && productId.startsWith('ic360_') ? productId.slice(6) : null);

// Devuelve el Price de Stripe que corresponde al precio vigente del paquete (lo crea la primera vez).
// El monto sale de la tabla planes, que edita el superadmin: si cambia el precio, se usa otro Price con otro lookup_key.
export async function precioStripe(plan, intervalo) {
  const cfg = INTERVALOS[intervalo];
  const monto = plan[cfg.campo];
  if (monto == null) throw Object.assign(new Error('Este paquete aún no tiene precio ' + intervalo), { status: 400 });
  const centavos = Math.round(Number(monto) * 100);
  if (!Number.isInteger(centavos) || centavos <= 0) throw Object.assign(new Error('Precio inválido para cobrar'), { status: 400 });
  const stripe = getStripe();
  const productId = productoDe(plan.id);
  try {
    const p = await stripe.products.retrieve(productId);
    if (p.name !== plan.nombre || !p.active) await stripe.products.update(productId, { name: plan.nombre, active: true });
  } catch (e) {
    if (e?.code !== 'resource_missing') throw e;
    await stripe.products.create({ id: productId, name: plan.nombre, metadata: { plan_id: plan.id } });
  }
  const lookup = `ic360_${plan.id}_${intervalo}_mxn_${centavos}`;
  const buscar = async () => (await stripe.prices.list({ lookup_keys: [lookup], active: true, limit: 1 })).data[0];
  const existente = await buscar();
  if (existente) return existente.id;
  try {
    const nuevo = await stripe.prices.create({
      product: productId, currency: 'mxn', unit_amount: centavos, recurring: { interval: cfg.interval }, lookup_key: lookup,
    });
    return nuevo.id;
  } catch (e) {
    const otro = await buscar(); // Otra petición lo creó al mismo tiempo.
    if (otro) return otro.id;
    throw e;
  }
}

// IVA que Stripe suma a cada cobro. Los precios de la app (tabla planes) son antes de IVA ("MXN + IVA"),
// así que Stripe cobra precio + 16 % y lo muestra desglosado en el pago y en el recibo.
// Es una tasa fija (Tax Rate) de Stripe, no Stripe Tax. Se busca por su metadata y se crea la primera vez.
export const IVA = { porcentaje: 16, clave: 'iva_16' };
let tasaIvaId = null;
export async function tasaIva() {
  if (tasaIvaId) return tasaIvaId;
  const stripe = getStripe();
  const buscar = async () => {
    for await (const t of stripe.taxRates.list({ active: true, limit: 100 })) {
      if (t.metadata?.ic360 === IVA.clave && t.percentage === IVA.porcentaje && !t.inclusive) return t.id;
    }
    return null;
  };
  tasaIvaId = await buscar();
  if (!tasaIvaId) {
    const t = await stripe.taxRates.create({
      display_name: 'IVA', description: `IVA ${IVA.porcentaje} % (InfraControl 360)`, percentage: IVA.porcentaje, inclusive: false,
      country: 'MX', jurisdiction: 'México', tax_type: 'vat', metadata: { ic360: IVA.clave },
    }, { idempotencyKey: `ic360-tasa-${IVA.clave}` });
    tasaIvaId = t.id;
  }
  return tasaIvaId;
}

// Copia a la empresa el estado de su suscripción. Se llama desde el webhook con la suscripción recién leída de Stripe.
// Si el paquete de la suscripción cambió, la empresa pasa a ese paquete con sus secciones.
export async function sincronizarSuscripcion(sub) {
  const customer = typeof sub.customer === 'string' ? sub.customer : sub.customer?.id;
  const item = sub.items?.data?.[0];
  const product = item?.price?.product;
  const planId = planDeProducto(typeof product === 'string' ? product : product?.id);
  const intervalo = item?.price?.recurring?.interval === 'year' ? 'anual' : item?.price?.recurring?.interval === 'month' ? 'mensual' : null;
  const vence = item?.current_period_end ? new Date(item.current_period_end * 1000).toISOString() : null;
  const [plan] = planId ? await sql`SELECT id, secciones FROM planes WHERE id = ${planId}` : [];
  // Solo se cambia el paquete mientras la suscripción está vigente.
  const vigente = ['active', 'trialing'].includes(sub.status);
  const rows = await sql`UPDATE empresas SET
      stripe_subscription_id = ${sub.id},
      suscripcion_estado = ${sub.status},
      suscripcion_intervalo = ${intervalo},
      suscripcion_vence = ${vence}::timestamptz,
      suscripcion_cancela_al_vencer = ${Boolean(sub.cancel_at_period_end)},
      secciones = CASE WHEN ${vigente && plan ? plan.id : null}::text IS NOT NULL AND plan_id IS DISTINCT FROM ${plan?.id ?? null}::text
                       THEN ${plan?.secciones ?? null}::text[] ELSE secciones END,
      plan_id = CASE WHEN ${vigente && plan ? plan.id : null}::text IS NOT NULL THEN ${plan?.id ?? null}::text ELSE plan_id END
    WHERE stripe_customer_id = ${customer}
      -- Un aviso atrasado de una suscripción vieja (cancelada) no pisa la suscripción actual de la empresa:
      -- solo se copia si es la misma suscripción, si la empresa no tenía ninguna o si esta está vigente.
      AND (stripe_subscription_id IS NULL OR stripe_subscription_id = ${sub.id} OR ${vigente}::boolean)
    RETURNING id`;
  // Prueba gratis: la primera vez que la empresa tiene una suscripción pagada, su alta queda marcada como convertida.
  if (sub.status === 'active' && rows.length) {
    try {
      await sql`UPDATE altas_prueba SET convertida_en = now() WHERE empresa_id = ANY(${rows.map((r) => r.id)}::uuid[]) AND convertida_en IS NULL`;
    } catch (e) {
      if (e?.code !== '42P01') throw e; // la tabla aún no existe (migración sin aplicar)
    }
  }
  return rows.length;
}
