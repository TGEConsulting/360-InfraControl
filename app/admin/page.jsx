'use client';
import React from 'react';
import Logo from '@/components/Logo';
import ThemeToggle from '@/components/ThemeToggle';
import { Card, Kicker, PageHead, Dialog, mix } from '@/components/ui';
import { InviteForm } from '@/components/Team';
import { AdminPruebas } from '@/components/AdminPruebas';
import { SECCIONES, ROLES, fmtPrecio } from '@/lib/plans';

async function call(path, opts) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Sesión expirada'); }
  if (res.status === 403) { window.location.href = '/app'; throw new Error('Sin permiso'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}
const COBRO = { active: 'Activa', trialing: 'En prueba', past_due: 'Pago pendiente', unpaid: 'Sin pagar', canceled: 'Cancelada', incomplete: 'Pago incompleto', incomplete_expired: 'No completado', paused: 'En pausa' };
const th = { textAlign: 'left', padding: '8px 10px', fontSize: 12, letterSpacing: '.06em', textTransform: 'uppercase', color: mix(72), fontWeight: 600 };
const td = { padding: '10px', borderTop: '1px solid var(--color-divider)', fontSize: 13.5, verticalAlign: 'top' };

// Un paquete: nombre, precios por escrito (vacío = "Precio por definir"), nota y secciones incluidas.
// Las secciones se pueden aplicar a todas las empresas con ese paquete; el servidor bloquea las que una empresa no tenga.
function PlanEditor({ p, reload, flash }) {
  const ini = React.useCallback(() => ({ nombre: p.nombre, precio_mensual: p.precio_mensual ?? '', precio_anual: p.precio_anual ?? '', nota: p.nota || '', secciones: p.secciones, aplicar: false }), [p]);
  const [f, setF] = React.useState(ini);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => setF(ini()), [ini]);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const cambiaSecc = f.secciones.length !== p.secciones.length || f.secciones.some((x) => !p.secciones.includes(x));
  const guardar = async (ev) => {
    ev.preventDefault(); setBusy(true);
    try {
      const r = await call('/api/admin/planes/' + p.id, { method: 'PATCH', body: JSON.stringify({
        nombre: f.nombre, nota: f.nota, secciones: f.secciones,
        precio_mensual: f.precio_mensual === '' ? null : f.precio_mensual, precio_anual: f.precio_anual === '' ? null : f.precio_anual,
        aplicar_a_empresas: f.aplicar && cambiaSecc,
      }) });
      await reload();
      flash(`Paquete ${r.plan.nombre} guardado` + (r.aplicadas ? ` y aplicado a ${r.aplicadas} empresa(s)` : ''));
    } catch (x) { flash(x.message); } finally { setBusy(false); }
  };
  const precio = (v) => (v === '' || v === null ? 'Precio por definir' : fmtPrecio(v));
  return (
    <form onSubmit={guardar} style={{ border: '1px solid var(--color-divider)', padding: 14, display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <label className="field" style={{ fontSize: 13, flex: '1 1 160px' }}>Nombre del paquete<input className="input" value={f.nombre} onChange={(e) => set('nombre', e.target.value)} /></label>
        <label className="field" style={{ fontSize: 13, flex: '1 1 150px' }}>Precio mensual (MXN, + IVA)<input className="input" inputMode="decimal" placeholder="Por definir" value={f.precio_mensual} onChange={(e) => set('precio_mensual', e.target.value)} /></label>
        <label className="field" style={{ fontSize: 13, flex: '1 1 150px' }}>Precio anual (MXN, + IVA)<input className="input" inputMode="decimal" placeholder="Por definir" value={f.precio_anual} onChange={(e) => set('precio_anual', e.target.value)} /></label>
      </div>
      <label className="field" style={{ fontSize: 13 }}>Nota visible con el precio (por ejemplo, si incluye implementación o capacitación)<input className="input" maxLength={300} value={f.nota} onChange={(e) => set('nota', e.target.value)} /></label>
      <div>
        <div style={{ fontSize: 13, marginBottom: 6 }}>Secciones incluidas</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(210px,1fr))', gap: 6 }}>
          {Object.entries(SECCIONES).map(([k, label]) => (
            <label key={k} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '7px 10px', border: '1px solid var(--color-divider)', fontSize: 13.5, cursor: 'pointer' }}>
              <input type="checkbox" checked={f.secciones.includes(k)} onChange={(e) => set('secciones', Object.keys(SECCIONES).filter((s) => (s === k ? e.target.checked : f.secciones.includes(s))))} />{label}
            </label>
          ))}
        </div>
      </div>
      {cambiaSecc && p.empresas > 0 && (
        <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13 }}>
          <input type="checkbox" checked={f.aplicar} onChange={(e) => set('aplicar', e.target.checked)} />
          <span>Aplicar también a las {p.empresas} empresa(s) con este paquete. Reemplaza sus secciones, incluidas las que personalizaste empresa por empresa.</span>
        </label>
      )}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <button className="btn btn-primary" disabled={busy || f.nombre.trim().length < 2 || !f.secciones.length}>{busy ? 'Guardando…' : 'Guardar paquete'}</button>
        <span style={{ fontSize: 12, color: mix(72) }}>Publicado hoy: {precio(p.precio_mensual)}{p.precio_mensual != null ? ' + IVA al mes' : ''}{p.precio_anual != null ? ` · ${fmtPrecio(p.precio_anual)} + IVA al año` : ''} · {p.empresas} empresa(s)</span>
      </div>
    </form>
  );
}

// Cada empresa tiene SU lista de secciones. El paquete es solo una plantilla que se puede aplicar.
function EmpresaPanel({ e, planes, reload, flash }) {
  const [det, setDet] = React.useState(null);
  const [tpl, setTpl] = React.useState(e.plan_id);
  const plan = planes.find((p) => p.id === e.plan_id);
  const custom = plan && (plan.secciones.length !== e.secciones.length || plan.secciones.some((x) => !e.secciones.includes(x)));
  const loadDet = React.useCallback(() => call('/api/admin/empresas/' + e.id).then(setDet), [e.id]);
  React.useEffect(() => { loadDet().catch((x) => flash(x.message)); }, [loadDet, flash]);
  const save = async (body, msg) => { try { await call('/api/admin/empresas/' + e.id, { method: 'PATCH', body: JSON.stringify(body) }); await reload(); flash(msg); } catch (x) { flash(x.message); } };
  const toggle = (k, on) => save({ secciones: Object.keys(SECCIONES).filter((s) => (s === k ? on : e.secciones.includes(s))) }, on ? 'Sección activada' : 'Sección desactivada');
  return (
    <div style={{ padding: 16, background: mix(4), display: 'grid', gap: 18 }}>
      <div>
        <Kicker>Secciones de {e.nombre}{custom ? ' · personalizado' : ''}</Kicker>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(230px,1fr))', gap: 6, marginTop: 8 }}>
          {Object.entries(SECCIONES).map(([k, label]) => (
            <label key={k} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 10px', border: '1px solid var(--color-divider)', fontSize: 14, cursor: 'pointer' }}>
              <input type="checkbox" checked={e.secciones.includes(k)} onChange={(ev) => toggle(k, ev.target.checked)} />{label}
            </label>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end', marginTop: 12 }}>
          <label className="field" style={{ fontSize: 13 }}>Paquete base (plantilla)
            <select className="input" value={tpl} onChange={(ev) => setTpl(ev.target.value)}>{planes.map((p) => <option key={p.id} value={p.id}>{p.nombre} · {p.secciones.length} secciones</option>)}</select>
          </label>
          <button className="btn btn-secondary" onClick={() => save({ plan_id: tpl }, 'Paquete aplicado a ' + e.nombre)}>Aplicar a esta empresa</button>
          <span style={{ fontSize: 12, color: mix(72) }}>Reemplaza las secciones de esta empresa por las del paquete. No afecta a otras.</span>
        </div>
      </div>
      <div>
        <Kicker>Invitar a esta empresa</Kicker>
        <div style={{ marginTop: 8 }}><InviteForm flash={flash} onCreate={(b) => call(`/api/admin/empresas/${e.id}/invitar`, { method: 'POST', body: JSON.stringify(b) }).then((r) => { loadDet(); return r; })} /></div>
      </div>
      {det && (<div>
        <Kicker>Usuarios ({det.usuarios.length}) e invitaciones ({det.invitaciones.length})</Kicker>
        {det.usuarios.map((u) => <div key={u.id} style={td}>{u.nombre} · {u.email} · {ROLES[u.rol]}{!u.activo && ' · inactivo'}</div>)}
        {det.invitaciones.map((i) => <div key={i.id} style={{ ...td, color: mix(72) }}>Pendiente: {i.email || 'sin correo'} · {ROLES[i.rol]} · vence {new Date(i.expira).toLocaleDateString('es-MX')}</div>)}
      </div>)}
    </div>
  );
}

export default function Admin() {
  const [d, setD] = React.useState(null);
  const [open, setOpen] = React.useState(null);
  const [nueva, setNueva] = React.useState({ nombre: '', plan_id: 'basico', adminEmail: '' });
  const [link, setLink] = React.useState('');
  const [toast, setToast] = React.useState('');
  const [confirm, setConfirm] = React.useState(null);
  const timer = React.useRef(null);
  const flash = React.useCallback((m) => { setToast(m); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(''), 4200); }, []);
  const reload = React.useCallback(() => call('/api/admin/empresas').then(setD), []);
  React.useEffect(() => { reload().catch((e) => flash(e.message)); }, [reload, flash]);

  const crear = async (ev) => {
    ev.preventDefault(); setLink('');
    try { const r = await call('/api/admin/empresas', { method: 'POST', body: JSON.stringify(nueva) }); setLink(r.link); setNueva({ nombre: '', plan_id: nueva.plan_id, adminEmail: '' }); reload(); flash('Empresa creada'); }
    catch (e) { flash(e.message); }
  };
  const patchEmpresa = async (id, body, msg) => { try { await call('/api/admin/empresas/' + id, { method: 'PATCH', body: JSON.stringify(body) }); await reload(); flash(msg); } catch (e) { flash(e.message); } };
  const entrar = async (id) => { try { await call('/api/admin/entrar', { method: 'POST', body: JSON.stringify({ empresa_id: id }) }); window.location.href = '/app'; } catch (e) { flash(e.message); } };
  const logout = async () => { try { await fetch('/api/login', { method: 'DELETE' }); } finally { window.location.href = '/'; } };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-bg)', color: 'var(--color-text)', fontFamily: 'var(--font-body)' }}>
      <header className="ic-head" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 16, padding: '12px clamp(14px,3vw,28px)', borderBottom: '1px solid var(--color-divider)', background: 'var(--color-surface)' }}>
        <Logo height={44} />
        <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 600, letterSpacing: '.04em', textTransform: 'uppercase', fontSize: 14, paddingLeft: 12, borderLeft: '1px solid var(--color-divider)' }}>InfraControl 360 · Superadmin</span>
        <div style={{ flex: 1 }} />
        <ThemeToggle />
        <button className="btn btn-secondary" onClick={logout}>Salir</button>
      </header>
      <main className="ic-main" style={{ padding: '24px clamp(14px,3vw,28px) 60px', maxWidth: 1180, margin: '0 auto' }}>
        <PageHead title="Administración de empresas" sub="Paquetes y precios, altas, pruebas gratis, secciones habilitadas y accesos" />
        {!d ? <div style={{ color: mix(72) }}>Cargando…</div> : (<>
          <Card style={{ padding: 18, marginBottom: 16 }}>
            <Kicker>Paquetes y precios</Kicker>
            <p style={{ fontSize: 13, color: mix(72), margin: '6px 0 12px' }}>Precios en pesos mexicanos, antes de IVA; la página pública los muestra con "+ IVA". Deja un precio vacío para que diga "Precio por definir".</p>
            <div style={{ display: 'grid', gap: 12 }}>{d.planes.map((p) => <PlanEditor key={p.id} p={p} reload={reload} flash={flash} />)}</div>
          </Card>
          <Card style={{ padding: 18, marginBottom: 16 }}>
            <Kicker>Nueva empresa</Kicker>
            <form onSubmit={crear} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end', marginTop: 10 }}>
              <label className="field" style={{ fontSize: 13, flex: '1 1 220px' }}>Nombre<input className="input" value={nueva.nombre} onChange={(e) => setNueva({ ...nueva, nombre: e.target.value })} /></label>
              <label className="field" style={{ fontSize: 13 }}>Paquete base<select className="input" value={nueva.plan_id} onChange={(e) => setNueva({ ...nueva, plan_id: e.target.value })}>{d.planes.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select></label>
              <label className="field" style={{ fontSize: 13, flex: '1 1 220px' }}>Correo del administrador (opcional)<input className="input" type="email" value={nueva.adminEmail} onChange={(e) => setNueva({ ...nueva, adminEmail: e.target.value })} /></label>
              <button className="btn btn-primary" disabled={nueva.nombre.trim().length < 2}>Crear y generar invitación</button>
            </form>
            {link && <div role="status" style={{ marginTop: 12, padding: 12, border: '1px solid var(--color-accent)' }}>
              <div style={{ fontSize: 13, marginBottom: 6 }}>Enlace para el administrador (un solo uso, 7 días). Solo se muestra ahora:</div>
              <input readOnly className="input" aria-label="Enlace de invitación" value={link} onFocus={(e) => e.target.select()} style={{ width: '100%', fontSize: 12.5 }} />
            </div>}
          </Card>
          <AdminPruebas flash={flash} />
          <Card style={{ padding: 18, overflowX: 'auto' }}>
            <Kicker>Empresas ({d.empresas.length})</Kicker>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 8 }}>
              <thead><tr><th style={th}>Empresa</th><th style={th}>Secciones</th><th style={th}>Cobro</th><th style={th}>Usuarios</th><th style={th}>Hallazgos</th><th style={th}>Estado</th><th style={th} /></tr></thead>
              <tbody>{d.empresas.map((e) => (<React.Fragment key={e.id}>
                <tr>
                  <td style={td}><b>{e.nombre}</b></td>
                  <td style={td}>{e.secciones.length} de {Object.keys(SECCIONES).length}<div style={{ fontSize: 12, color: mix(72) }}>Base: {d.planes.find((p) => p.id === e.plan_id)?.nombre}</div></td>
                  <td style={td}>{e.suscripcion_estado ? (COBRO[e.suscripcion_estado] || e.suscripcion_estado) : e.prueba_vence ? `Prueba gratis ${new Date(e.prueba_vence) > new Date() ? 'hasta' : 'vencida el'} ${new Date(e.prueba_vence).toLocaleDateString('es-MX')}` : 'Sin suscripción'}{e.suscripcion_intervalo && <div style={{ fontSize: 12, color: mix(72) }}>{e.suscripcion_intervalo}{e.suscripcion_cancela_al_vencer ? ' · cancela al vencer' : ''}</div>}</td>
                  <td style={td}>{e.usuarios}</td><td style={td}>{e.hallazgos}</td>
                  <td style={td}>{e.activa ? 'Activa' : 'Suspendida'}</td>
                  <td style={{ ...td, whiteSpace: 'nowrap' }}>
                    <button className="btn btn-primary" disabled={!e.activa} title={e.activa ? '' : 'Reactiva la empresa para entrar'} onClick={() => entrar(e.id)}>Entrar</button>{' '}
                    <button className="btn btn-secondary" aria-expanded={open === e.id} onClick={() => setOpen(open === e.id ? null : e.id)}>{open === e.id ? 'Cerrar' : 'Gestionar'}</button>{' '}
                    <button className="btn btn-secondary" onClick={() => e.activa ? setConfirm(e) : patchEmpresa(e.id, { activa: true }, 'Empresa reactivada')}>{e.activa ? 'Suspender' : 'Reactivar'}</button>
                  </td>
                </tr>
                {open === e.id && <tr><td colSpan={7} style={{ padding: 0 }}><EmpresaPanel e={e} planes={d.planes} reload={reload} flash={flash} /></td></tr>}
              </React.Fragment>))}</tbody>
            </table>
          </Card>
        </>)}
      </main>
      {confirm && <Dialog title="Suspender empresa" onCancel={() => setConfirm(null)} onOk={() => { patchEmpresa(confirm.id, { activa: false }, 'Empresa suspendida'); setConfirm(null); }} okLabel="Suspender"><p style={{ margin: 0, fontSize: 14 }}>¿Suspender a {confirm.nombre}? Sus usuarios no podrán entrar hasta que la reactives. No se borra ningún dato.</p></Dialog>}
      {toast && <div role="status" style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 60, background: 'var(--color-accent-700)', color: '#fff', padding: '12px 18px', boxShadow: 'var(--shadow-lg)', fontSize: 13.5, fontFamily: 'var(--font-heading)', fontWeight: 600, maxWidth: 380 }}>{toast}</div>}
    </div>
  );
}
