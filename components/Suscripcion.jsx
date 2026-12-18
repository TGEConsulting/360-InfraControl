'use client';
import React from 'react';
import { Card, Kicker, PageHead, mix } from './ui';
import { SECCIONES, fmtPrecio } from '@/lib/plans';

async function call(path, opts) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

const ESTADOS = {
  active: 'Activa', trialing: 'En periodo de prueba', past_due: 'Pago pendiente', unpaid: 'Sin pagar',
  canceled: 'Cancelada', incomplete: 'Pago incompleto', incomplete_expired: 'Pago no completado', paused: 'En pausa',
};
const fecha = (d) => (d ? new Date(d).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }) : '—');

// Suscripción de la empresa: pago con Stripe Checkout y administración en el portal de Stripe. Solo administradores.
export function Suscripcion({ flash }) {
  const [d, setD] = React.useState(null);
  const [busy, setBusy] = React.useState('');
  React.useEffect(() => { call('/api/suscripcion').then(setD).catch((e) => flash(e.message)); }, [flash]);
  const ir = async (path, body, key) => {
    setBusy(key);
    try { const { url } = await call(path, { method: 'POST', body: JSON.stringify(body || {}) }); window.location.href = url; }
    catch (e) { flash(e.message); setBusy(''); }
  };
  if (!d) return <div style={{ padding: 40, color: mix(72) }}>Cargando…</div>;
  const sub = d.suscripcion;
  const vigente = sub && ['active', 'trialing', 'past_due', 'incomplete'].includes(sub.estado);
  return (
    <section className="ic-screen" style={{ padding: '24px 28px 40px', maxWidth: 1200 }}>
      <PageHead title="Suscripción" sub="Tu paquete de InfraControl 360 y su pago" />
      <Card style={{ padding: 18, marginBottom: 16, gap: 8 }}>
        <Kicker>Estado</Kicker>
        {sub ? (<div style={{ fontSize: 14 }}>
          <b>{ESTADOS[sub.estado] || sub.estado}</b> · paquete {d.planes.find((p) => p.id === d.plan_id)?.nombre} · pago {sub.intervalo || '—'}
          {sub.vence && <> · {sub.cancela_al_vencer ? 'termina el' : 'se renueva el'} {fecha(sub.vence)}</>}
        </div>) : d.prueba && !d.prueba.pagando ? <div style={{ fontSize: 14 }}>
          <b>{d.prueba.vencida ? 'Prueba gratis terminada' : 'En prueba gratis'}</b> · paquete {d.planes.find((p) => p.id === d.plan_id)?.nombre} · {d.prueba.vencida ? 'terminó' : 'termina'} el {fecha(d.prueba.vence)}.
          {!d.prueba.vencida && <> Si pagas antes, la prueba termina en ese momento y empieza tu suscripción.</>}
        </div> : <div style={{ fontSize: 14, color: mix(72) }}>Sin suscripción de pago. Paquete actual: {d.planes.find((p) => p.id === d.plan_id)?.nombre}.</div>}
        {d.puede_administrar && <div><button className="btn btn-secondary" disabled={!!busy || !d.configurado} onClick={() => ir('/api/suscripcion/portal', null, 'portal')}>{busy === 'portal' ? 'Abriendo…' : 'Administrar suscripción'}</button>
          <span style={{ fontSize: 12, color: mix(72), marginLeft: 10 }}>Tarjeta, facturas y cancelación, en Stripe.</span></div>}
        {!d.configurado && <div style={{ fontSize: 13, color: mix(72) }}>El pago en línea aún no está disponible. Para contratar, comunícate con TGE Consulting.</div>}
      </Card>
      {!vigente && d.configurado && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 14 }}>
          {d.planes.map((p) => (
            <Card key={p.id} style={{ padding: 18, gap: 10 }}>
              <h3 style={{ margin: 0 }}>{p.nombre}</h3>
              <div style={{ fontSize: 14 }}>{p.precio_mensual != null ? <><b>{fmtPrecio(p.precio_mensual)}</b> MXN + IVA al mes</> : 'Precio por definir'}</div>
              {p.precio_anual != null && <div style={{ fontSize: 13, color: mix(72) }}>o {fmtPrecio(p.precio_anual)} MXN + IVA al año</div>}
              {p.nota && <div style={{ fontSize: 12.5, color: mix(72) }}>{p.nota}</div>}
              <div style={{ fontSize: 12.5, color: mix(72) }}>{p.secciones.map((k) => SECCIONES[k]).join(' · ')}</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 'auto' }}>
                {p.precio_mensual != null && <button className="btn btn-primary" disabled={!!busy} onClick={() => ir('/api/suscripcion/checkout', { plan_id: p.id, intervalo: 'mensual' }, p.id + 'm')}>{busy === p.id + 'm' ? 'Abriendo…' : 'Pagar mensual'}</button>}
                {p.precio_anual != null && <button className="btn btn-secondary" disabled={!!busy} onClick={() => ir('/api/suscripcion/checkout', { plan_id: p.id, intervalo: 'anual' }, p.id + 'a')}>{busy === p.id + 'a' ? 'Abriendo…' : 'Pagar anual'}</button>}
                {p.precio_mensual == null && p.precio_anual == null && <span style={{ fontSize: 12.5, color: mix(72) }}>Pide tu cotización a TGE Consulting.</span>}
              </div>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
