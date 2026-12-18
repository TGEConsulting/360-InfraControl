'use client';
import React from 'react';
import { Card, Kicker, mix } from './ui';

async function call(path, opts) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Sesión expirada'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

const ESTADOS = [
  ['', 'Todas'], ['sin_verificar', 'Sin verificar correo'], ['en_prueba', 'En prueba'], ['vencida', 'Prueba vencida'],
  ['pagando', 'Pasó a pagar'], ['sin_empresa', 'Empresa borrada'],
];
const ETIQUETA = Object.fromEntries(ESTADOS);
const TONO = { en_prueba: 'var(--color-accent-text)', vencida: 'var(--warn)', pagando: 'var(--ok)', sin_verificar: mix(72), sin_empresa: mix(72) };
const th = { textAlign: 'left', padding: '8px 10px', fontSize: 12, letterSpacing: '.06em', textTransform: 'uppercase', color: mix(72), fontWeight: 600, whiteSpace: 'nowrap' };
const td = { padding: '10px', borderTop: '1px solid var(--color-divider)', fontSize: 13.5, verticalAlign: 'top' };
const sub = { fontSize: 12, color: mix(72) };
const TZ = 'America/Mexico_City';
const dia = (d) => (d ? new Date(d).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ }) : '—');
const hora = (d) => new Date(d).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
// Último día de prueba en formato AAAA-MM-DD (la fecha guardada es el inicio del día siguiente, hora del centro de México).
const ultimoDia = (d) => new Date(new Date(d).getTime() - 1).toLocaleDateString('en-CA', { timeZone: TZ });

// Ajustes de la prueba gratis (días, paquete, alta abierta).
function Ajustes({ d, reload, flash }) {
  const [f, setF] = React.useState({ dias: d.config.dias, plan_id: d.config.plan_id, alta_abierta: d.config.alta_abierta });
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => setF({ dias: d.config.dias, plan_id: d.config.plan_id, alta_abierta: d.config.alta_abierta }), [d.config]);
  const guardar = async (ev) => {
    ev.preventDefault(); setBusy(true);
    try { await call('/api/admin/pruebas', { method: 'PATCH', body: JSON.stringify({ ...f, dias: Number(f.dias) }) }); await reload(); flash('Ajustes de la prueba guardados'); }
    catch (x) { flash(x.message); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={guardar} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end', marginTop: 10 }}>
      <label className="field" style={{ fontSize: 13, width: 140 }}>Días de prueba
        <input className="input" type="number" min={1} max={365} required value={f.dias} onChange={(e) => setF({ ...f, dias: e.target.value })} />
      </label>
      <label className="field" style={{ fontSize: 13 }}>Paquete durante la prueba
        <select className="input" value={f.plan_id} onChange={(e) => setF({ ...f, plan_id: e.target.value })}>{d.planes.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select>
      </label>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13.5, minHeight: 40 }}>
        <input type="checkbox" checked={f.alta_abierta} onChange={(e) => setF({ ...f, alta_abierta: e.target.checked })} />Permitir altas nuevas
      </label>
      <button className="btn btn-primary" disabled={busy || !(Number(f.dias) >= 1 && Number(f.dias) <= 365)}>{busy ? 'Guardando…' : 'Guardar ajustes'}</button>
      <span style={{ ...sub, flexBasis: '100%' }}>
        Los días nuevos aplican a quien active su prueba desde ahora; para alargar una prueba que ya corre, cambia su fecha en la tabla.
        {!d.correo_configurado && ' El envío de correo no está configurado, así que la página de prueba gratis se muestra como no disponible.'}
      </span>
    </form>
  );
}

function Vence({ a, reload, flash }) {
  const [edit, setEdit] = React.useState(false);
  const [v, setV] = React.useState('');
  if (!a.empresa_prueba_vence) return a.correo_verificado_en && a.empresa_existe ? <span style={sub}>Sin límite</span> : <span style={sub}>—</span>;
  if (!edit) return (<>
    {dia(new Date(new Date(a.empresa_prueba_vence).getTime() - 1))}
    <div><button className="btn btn-secondary" style={{ padding: '2px 10px', marginTop: 4, fontSize: 12.5 }} onClick={() => { setV(ultimoDia(a.empresa_prueba_vence)); setEdit(true); }}>Cambiar</button></div>
  </>);
  const guardar = async () => {
    try { await call('/api/admin/pruebas/' + a.id, { method: 'PATCH', body: JSON.stringify({ vence: v }) }); setEdit(false); await reload(); flash('Fecha de fin de prueba actualizada'); }
    catch (x) { flash(x.message); }
  };
  return (
    <div style={{ display: 'grid', gap: 4 }}>
      <input className="input" type="date" aria-label={'Último día de prueba de ' + a.empresa_nombre} value={v} onChange={(e) => setV(e.target.value)} style={{ fontSize: 12.5, padding: '4px 6px' }} />
      <div style={{ display: 'flex', gap: 4 }}>
        <button className="btn btn-primary" style={{ padding: '2px 10px', fontSize: 12.5 }} disabled={!v} onClick={guardar}>Guardar</button>
        <button className="btn btn-secondary" style={{ padding: '2px 10px', fontSize: 12.5 }} onClick={() => setEdit(false)}>Cancelar</button>
      </div>
    </div>
  );
}

// Altas de prueba gratis: quién se registró, si verificó su correo, cuándo vence y si pasó a pagar.
export function AdminPruebas({ flash }) {
  const [filtro, setFiltro] = React.useState({ q: '', estado: '', desde: '', hasta: '' });
  const [d, setD] = React.useState(null);
  const [cargando, setCargando] = React.useState(false);
  const qs = new URLSearchParams(Object.entries(filtro).filter(([, v]) => v)).toString();
  const reload = React.useCallback(() => {
    setCargando(true);
    return call('/api/admin/pruebas' + (qs ? '?' + qs : '')).then(setD).finally(() => setCargando(false));
  }, [qs]);
  React.useEffect(() => {
    const t = setTimeout(() => { reload().catch((x) => flash(x.message)); }, 300); // espera a que se deje de escribir
    return () => clearTimeout(t);
  }, [reload, flash]);
  const set = (k) => (e) => setFiltro({ ...filtro, [k]: e.target.value });

  return (
    <Card style={{ padding: 18, marginBottom: 16, overflowX: 'auto' }}>
      <Kicker>Altas de prueba gratis</Kicker>
      {!d ? <div style={{ color: mix(72), marginTop: 8 }}>Cargando…</div>
        : !d.migracion ? <p style={{ fontSize: 13.5, margin: '8px 0 0' }}>Falta aplicar en la base la migración <b>2026-12-18_prueba_gratis.sql</b>. Mientras tanto la página de prueba gratis se muestra como no disponible.</p>
        : (<>
          <Ajustes d={d} reload={reload} flash={flash} />
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end', margin: '18px 0 10px' }}>
            <label className="field" style={{ fontSize: 13, flex: '1 1 220px' }}>Buscar
              <input className="input" type="search" placeholder="Empresa, nombre, correo o teléfono" value={filtro.q} onChange={set('q')} />
            </label>
            <label className="field" style={{ fontSize: 13 }}>Estado
              <select className="input" value={filtro.estado} onChange={set('estado')}>{ESTADOS.map(([k, l]) => <option key={k} value={k}>{l}{k && d.resumen ? ` (${d.resumen[k] ?? 0})` : ` (${d.total})`}</option>)}</select>
            </label>
            <label className="field" style={{ fontSize: 13 }}>Desde<input className="input" type="date" value={filtro.desde} onChange={set('desde')} /></label>
            <label className="field" style={{ fontSize: 13 }}>Hasta<input className="input" type="date" value={filtro.hasta} onChange={set('hasta')} /></label>
            {qs && <button className="btn btn-secondary" onClick={() => setFiltro({ q: '', estado: '', desde: '', hasta: '' })}>Quitar filtros</button>}
          </div>
          <div style={sub} aria-live="polite">
            {cargando ? 'Actualizando…' : `${d.altas.length} alta(s)`} · En prueba {d.resumen.en_prueba} · Vencidas {d.resumen.vencida} · Pasaron a pagar {d.resumen.pagando} · Sin verificar {d.resumen.sin_verificar}
            {d.recortado && ' · Se muestran las 1,000 más recientes: usa los filtros para ver otras.'}
          </div>
          {d.altas.length === 0 ? <p style={{ fontSize: 13.5, color: mix(72) }}>{qs ? 'Ninguna alta coincide con los filtros.' : 'Todavía no hay altas de prueba.'}</p> : (
            <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 8 }}>
              <thead><tr><th style={th}>Fecha</th><th style={th}>Empresa</th><th style={th}>Contacto</th><th style={th}>Correo</th><th style={th}>Prueba hasta</th><th style={th}>Estado</th></tr></thead>
              <tbody>{d.altas.map((a) => (
                <tr key={a.id}>
                  <td style={{ ...td, whiteSpace: 'nowrap' }}>{dia(a.created_at)}<div style={sub}>{hora(a.created_at)}</div></td>
                  <td style={td}><b>{a.empresa_nombre}</b>{a.plan && <div style={sub}>{a.plan}{a.empresa_activa === false ? ' · suspendida' : ''}</div>}</td>
                  <td style={td}>{a.nombre}<div style={sub}><a href={'mailto:' + a.email}>{a.email}</a></div><div style={sub}><a href={'tel:' + a.telefono}>{a.telefono}</a></div></td>
                  <td style={td}>{a.correo_verificado_en ? <>Verificado<div style={sub}>{dia(a.correo_verificado_en)}</div></> : <span style={{ color: mix(72) }}>Sin verificar</span>}</td>
                  <td style={{ ...td, whiteSpace: 'nowrap' }}><Vence a={a} reload={reload} flash={flash} /></td>
                  <td style={td}><span style={{ color: TONO[a.estado], fontWeight: 600 }}>{ETIQUETA[a.estado]}</span>
                    {a.convertida_en && <div style={sub}>desde {dia(a.convertida_en)}</div>}
                  </td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </>)}
    </Card>
  );
}
