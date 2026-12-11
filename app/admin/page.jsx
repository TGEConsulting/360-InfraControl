'use client';
import React from 'react';
import Logo from '@/components/Logo';
import ThemeToggle from '@/components/ThemeToggle';
import { Card, Kicker, PageHead, Dialog, mix } from '@/components/ui';
import { InviteForm } from '@/components/Team';
import { SECCIONES, ROLES } from '@/lib/plans';

async function call(path, opts) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Sesión expirada'); }
  if (res.status === 403) { window.location.href = '/app'; throw new Error('Sin permiso'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}
const th = { textAlign: 'left', padding: '8px 10px', fontSize: 12, letterSpacing: '.06em', textTransform: 'uppercase', color: mix(72), fontWeight: 600 };
const td = { padding: '10px', borderTop: '1px solid var(--color-divider)', fontSize: 13.5, verticalAlign: 'top' };

// Estado de una sección para una empresa: 'paquete' (según su paquete), 'activar' (extra) o 'quitar'.
const stateOf = (e, s) => (e.secciones_extra.includes(s) ? 'activar' : e.secciones_quitadas.includes(s) ? 'quitar' : 'paquete');

function EmpresaPanel({ e, planes, reload, flash }) {
  const [det, setDet] = React.useState(null);
  const plan = planes.find((p) => p.id === e.plan_id);
  const loadDet = React.useCallback(() => call('/api/admin/empresas/' + e.id).then(setDet), [e.id]);
  React.useEffect(() => { loadDet().catch((x) => flash(x.message)); }, [loadDet, flash]);
  const save = async (body, msg) => { try { await call('/api/admin/empresas/' + e.id, { method: 'PATCH', body: JSON.stringify(body) }); await reload(); flash(msg); } catch (x) { flash(x.message); } };
  const setSec = (s, v) => save({
    secciones_extra: v === 'activar' ? [...new Set([...e.secciones_extra, s])] : e.secciones_extra.filter((x) => x !== s),
    secciones_quitadas: v === 'quitar' ? [...new Set([...e.secciones_quitadas, s])] : e.secciones_quitadas.filter((x) => x !== s),
  }, 'Secciones actualizadas');
  return (
    <div style={{ padding: 16, background: mix(4), display: 'grid', gap: 18 }}>
      <div>
        <Kicker>Secciones habilitadas</Kicker>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(250px,1fr))', gap: 8, marginTop: 8 }}>
          {Object.entries(SECCIONES).map(([k, label]) => {
            const st = stateOf(e, k), enPaquete = plan?.secciones.includes(k);
            const activa = st === 'activar' || (st === 'paquete' && enPaquete);
            return (<label key={k} className="field" style={{ fontSize: 13, display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
              <span>{activa ? '● ' : '○ '}{label}</span>
              <select className="input" aria-label={'Sección ' + label} value={st} onChange={(ev) => setSec(k, ev.target.value)} style={{ width: 150 }}>
                <option value="paquete">Según paquete{enPaquete ? ' (sí)' : ' (no)'}</option>
                <option value="activar">Activar</option><option value="quitar">Quitar</option>
              </select>
            </label>);
          })}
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
  const [tab, setTab] = React.useState('empresas');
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
  const savePlan = async (p, secciones) => { try { await call('/api/admin/planes', { method: 'PATCH', body: JSON.stringify({ id: p.id, secciones }) }); await reload(); flash('Paquete actualizado'); } catch (e) { flash(e.message); } };
  const entrar = async (id) => { try { await call('/api/admin/entrar', { method: 'POST', body: JSON.stringify({ empresa_id: id }) }); window.location.href = '/app'; } catch (e) { flash(e.message); } };
  const logout = async () => { try { await fetch('/api/login', { method: 'DELETE' }); } finally { window.location.href = '/'; } };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-bg)', color: 'var(--color-text)', fontFamily: 'var(--font-body)' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 28px', borderBottom: '1px solid var(--color-divider)', background: 'var(--color-surface)' }}>
        <Logo height={44} />
        <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 600, letterSpacing: '.04em', textTransform: 'uppercase', fontSize: 14, paddingLeft: 12, borderLeft: '1px solid var(--color-divider)' }}>InfraControl 360 · Superadmin</span>
        <div style={{ flex: 1 }} />
        <ThemeToggle />
        <button className="btn btn-secondary" onClick={logout}>Salir</button>
      </header>
      <main style={{ padding: '24px 28px 60px', maxWidth: 1180, margin: '0 auto' }}>
        <PageHead title="Administración de empresas" sub="Altas, paquetes y secciones habilitadas por empresa" />
        <div role="tablist" style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          {[['empresas', 'Empresas'], ['paquetes', 'Paquetes']].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'btn btn-primary' : 'btn btn-secondary'} onClick={() => setTab(k)}>{l}</button>)}
        </div>
        {!d ? <div style={{ color: mix(72) }}>Cargando…</div> : tab === 'empresas' ? (<>
          <Card style={{ padding: 18, marginBottom: 16 }}>
            <Kicker>Nueva empresa</Kicker>
            <form onSubmit={crear} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end', marginTop: 10 }}>
              <label className="field" style={{ fontSize: 13, flex: '1 1 220px' }}>Nombre<input className="input" value={nueva.nombre} onChange={(e) => setNueva({ ...nueva, nombre: e.target.value })} /></label>
              <label className="field" style={{ fontSize: 13 }}>Paquete<select className="input" value={nueva.plan_id} onChange={(e) => setNueva({ ...nueva, plan_id: e.target.value })}>{d.planes.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select></label>
              <label className="field" style={{ fontSize: 13, flex: '1 1 220px' }}>Correo del administrador (opcional)<input className="input" type="email" value={nueva.adminEmail} onChange={(e) => setNueva({ ...nueva, adminEmail: e.target.value })} /></label>
              <button className="btn btn-primary" disabled={nueva.nombre.trim().length < 2}>Crear y generar invitación</button>
            </form>
            {link && <div role="status" style={{ marginTop: 12, padding: 12, border: '1px solid var(--color-accent)' }}>
              <div style={{ fontSize: 13, marginBottom: 6 }}>Enlace para el administrador (un solo uso, 7 días). Solo se muestra ahora:</div>
              <input readOnly className="input" aria-label="Enlace de invitación" value={link} onFocus={(e) => e.target.select()} style={{ width: '100%', fontSize: 12.5 }} />
            </div>}
          </Card>
          <Card style={{ padding: 18, overflowX: 'auto' }}>
            <Kicker>Empresas ({d.empresas.length})</Kicker>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 8 }}>
              <thead><tr><th style={th}>Empresa</th><th style={th}>Paquete</th><th style={th}>Usuarios</th><th style={th}>Hallazgos</th><th style={th}>Estado</th><th style={th} /></tr></thead>
              <tbody>{d.empresas.map((e) => (<React.Fragment key={e.id}>
                <tr>
                  <td style={td}><b>{e.nombre}</b></td>
                  <td style={td}><select className="input" aria-label={'Paquete de ' + e.nombre} value={e.plan_id} onChange={(ev) => patchEmpresa(e.id, { plan_id: ev.target.value }, 'Paquete cambiado')}>{d.planes.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select></td>
                  <td style={td}>{e.usuarios}</td><td style={td}>{e.hallazgos}</td>
                  <td style={td}>{e.activa ? 'Activa' : 'Suspendida'}</td>
                  <td style={{ ...td, whiteSpace: 'nowrap' }}>
                    <button className="btn btn-primary" disabled={!e.activa} title={e.activa ? '' : 'Reactiva la empresa para entrar'} onClick={() => entrar(e.id)}>Entrar</button>{' '}
                    <button className="btn btn-secondary" aria-expanded={open === e.id} onClick={() => setOpen(open === e.id ? null : e.id)}>{open === e.id ? 'Cerrar' : 'Gestionar'}</button>{' '}
                    <button className="btn btn-secondary" onClick={() => e.activa ? setConfirm(e) : patchEmpresa(e.id, { activa: true }, 'Empresa reactivada')}>{e.activa ? 'Suspender' : 'Reactivar'}</button>
                  </td>
                </tr>
                {open === e.id && <tr><td colSpan={6} style={{ padding: 0 }}><EmpresaPanel e={e} planes={d.planes} reload={reload} flash={flash} /></td></tr>}
              </React.Fragment>))}</tbody>
            </table>
          </Card>
        </>) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 16 }}>
            {d.planes.map((p) => (
              <Card key={p.id} style={{ padding: 18 }}>
                <Kicker>{p.nombre}</Kicker>
                <div style={{ fontSize: 12, color: mix(72), margin: '4px 0 10px' }}>{d.empresas.filter((e) => e.plan_id === p.id).length} empresa(s) · los cambios aplican a todas</div>
                {Object.entries(SECCIONES).map(([k, l]) => (
                  <label key={k} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '5px 0', fontSize: 13.5 }}>
                    <input type="checkbox" checked={p.secciones.includes(k)} onChange={(e) => savePlan(p, e.target.checked ? [...p.secciones, k] : p.secciones.filter((x) => x !== k))} />{l}
                  </label>
                ))}
              </Card>
            ))}
          </div>
        )}
      </main>
      {confirm && <Dialog title="Suspender empresa" onCancel={() => setConfirm(null)} onOk={() => { patchEmpresa(confirm.id, { activa: false }, 'Empresa suspendida'); setConfirm(null); }} okLabel="Suspender"><p style={{ margin: 0, fontSize: 14 }}>¿Suspender a {confirm.nombre}? Sus usuarios no podrán entrar hasta que la reactives. No se borra ningún dato.</p></Dialog>}
      {toast && <div role="status" style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 60, background: 'var(--color-accent-700)', color: '#fff', padding: '12px 18px', boxShadow: 'var(--shadow-lg)', fontSize: 13.5, fontFamily: 'var(--font-heading)', fontWeight: 600, maxWidth: 380 }}>{toast}</div>}
    </div>
  );
}
