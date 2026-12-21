'use client';
import React from 'react';
import { CreditCard, ExternalLink } from 'lucide-react';
import { Card, Kicker, PageHead, Ico } from './ui';
import { LoadingState, ErrorState } from './estados';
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
  const [err, setErr] = React.useState('');
  const [intento, setIntento] = React.useState(0);
  React.useEffect(() => { setErr(''); call('/api/suscripcion').then(setD).catch((e) => setErr(e.message)); }, [intento]);
  const ir = async (path, body, key) => {
    setBusy(key);
    try { const { url } = await call(path, { method: 'POST', body: JSON.stringify(body || {}) }); window.location.href = url; }
    catch (e) { flash('No se pudo abrir Stripe: ' + e.message, 'error'); setBusy(''); }
  };
  if (err) return <section className="ic-screen ic-page"><ErrorState mensaje={'No se pudo cargar la suscripción. ' + err} onReintentar={() => setIntento((n) => n + 1)} /></section>;
  if (!d) return <section className="ic-screen ic-page"><LoadingState etiqueta="Cargando la suscripción" filas={3} /></section>;
  const sub = d.suscripcion;
  const vigente = sub && ['active', 'trialing', 'past_due', 'incomplete'].includes(sub.estado);
  return (
    <section className="ic-screen ic-page ic-w-1200">
      <PageHead title="Suscripción" sub="Tu paquete de InfraControl 360 y su pago" />
      <Card className="ic-panel ic-gap8">
        <Kicker>Estado</Kicker>
        {sub ? (<div className="ic-text">
          <b>{ESTADOS[sub.estado] || sub.estado}</b> · paquete {d.planes.find((p) => p.id === d.plan_id)?.nombre} · pago {sub.intervalo || '—'}
          {sub.vence && <> · {sub.cancela_al_vencer ? 'termina el' : 'se renueva el'} {fecha(sub.vence)}</>}
        </div>) : d.prueba && !d.prueba.pagando && d.prueba.vence ? <div className="ic-text">
          <b>{d.prueba.vencida ? 'Prueba gratis terminada' : 'En prueba gratis'}</b> · paquete {d.planes.find((p) => p.id === d.plan_id)?.nombre} · {d.prueba.vencida ? 'terminó' : 'termina'} el {fecha(d.prueba.vence)}.
          {!d.prueba.vencida && <> Si pagas antes, la prueba termina en ese momento y empieza tu suscripción.</>}
        </div> : <div className="ic-text ic-mute">Sin suscripción de pago. Paquete actual: {d.planes.find((p) => p.id === d.plan_id)?.nombre}.</div>}
        {d.puede_administrar && <div><button className="btn btn-secondary" disabled={!!busy || !d.configurado} onClick={() => ir('/api/suscripcion/portal', null, 'portal')}><Ico i={ExternalLink} />{busy === 'portal' ? 'Abriendo…' : 'Administrar suscripción'}</button>
          <span className="ic-sm ic-ml8">Tarjeta, facturas y cancelación, en Stripe.</span></div>}
        {!d.configurado && <div className="ic-text ic-mute">El pago en línea aún no está disponible. Para contratar, comunícate con TGE Consulting.</div>}
      </Card>
      {!vigente && d.configurado && <p className="ic-sm ic-m0">Precios antes de IVA. Al pagar se suma el IVA (16 %), desglosado en el pago y en el recibo.</p>}
      {!vigente && d.configurado && (
        <div className="ic-grid ic-g-planes">
          {d.planes.map((p) => (
            <Card key={p.id} className="ic-plan-card">
              <h3 className="ic-m0">{p.nombre}</h3>
              <div className="ic-text">{p.precio_mensual != null ? <><b>{fmtPrecio(p.precio_mensual)}</b> MXN + IVA al mes</> : 'Precio por definir'}</div>
              {p.precio_anual != null && <div className="ic-text ic-mute">o {fmtPrecio(p.precio_anual)} MXN + IVA al año</div>}
              {p.nota && <div className="ic-sm">{p.nota}</div>}
              <div className="ic-sm">{p.secciones.map((k) => SECCIONES[k]).join(' · ')}</div>
              <div className="ic-row-wrap ic-push-end">
                {p.precio_mensual != null && <button className="btn btn-primary" disabled={!!busy} onClick={() => ir('/api/suscripcion/checkout', { plan_id: p.id, intervalo: 'mensual' }, p.id + 'm')}><Ico i={CreditCard} />{busy === p.id + 'm' ? 'Abriendo…' : 'Pagar mensual'}</button>}
                {p.precio_anual != null && <button className="btn btn-secondary" disabled={!!busy} onClick={() => ir('/api/suscripcion/checkout', { plan_id: p.id, intervalo: 'anual' }, p.id + 'a')}>{busy === p.id + 'a' ? 'Abriendo…' : 'Pagar anual'}</button>}
                {p.precio_mensual == null && p.precio_anual == null && <span className="ic-sm">Pide tu cotización a TGE Consulting.</span>}
              </div>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
