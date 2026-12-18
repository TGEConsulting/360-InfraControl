import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { requireEmpresa } from '@/lib/session';
import { getStripe } from '@/lib/stripe';
export const dynamic = 'force-dynamic';

// POST → { url } del portal de cliente de Stripe (tarjeta, facturas, cambio de paquete o cancelación). Solo administradores.
export async function POST(req) {
  const { s, res } = await requireEmpresa((x) => x.perms.usuarios, null, { permitirSuspendida: true });
  if (res) return res;
  const [e] = await sql`SELECT stripe_customer_id FROM empresas WHERE id = ${s.empresa.id}`;
  if (!e?.stripe_customer_id) return NextResponse.json({ error: 'La empresa aún no tiene cuenta de cobro' }, { status: 404 });
  try {
    const portal = await getStripe().billingPortal.sessions.create({ customer: e.stripe_customer_id, return_url: `${new URL(req.url).origin}/app` });
    return NextResponse.json({ url: portal.url });
  } catch (err) {
    return NextResponse.json({ error: 'No se pudo abrir el portal: ' + err.message }, { status: err.status || 502 });
  }
}
