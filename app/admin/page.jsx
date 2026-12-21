'use client';
import React from 'react';
import Logo from '@/components/Logo';
import ThemeToggle from '@/components/ThemeToggle';
import { Building, LogIn, Save, Settings2 } from 'lucide-react';
import { Card, Kicker, PageHead, Dialog, Ico } from '@/components/ui';
import { LoadingState, ErrorState, Toast, useAvisos } from '@/components/estados';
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
    } catch (x) { flash('No se pudo guardar el paquete: ' + x.message, 'error'); } finally { setBusy(false); }
  };
  const precio = (v) => (v === '' || v === null ? 'Precio por definir' : fmtPrecio(v));
  return (
    <form onSubmit={guardar} className="ic-adm-plan">
      <div className="ic-invite-form">
        <div className="field ic-flex-160"><label htmlFor={'pn-' + p.id}>Nombre del paquete <span className="ic-req" aria-hidden="true">*</span></label><input id={'pn-' + p.id} className="input" required aria-required="true" value={f.nombre} onChange={(e) => set('nombre', e.target.value)} /></div>
        <label className="field ic-flex-150">Precio mensual (MXN, + IVA)<input className="input" inputMode="decimal" placeholder="Por definir" value={f.precio_mensual} onChange={(e) => set('precio_mensual', e.target.value)} /></label>
        <label className="field ic-flex-150">Precio anual (MXN, + IVA)<input className="input" inputMode="decimal" placeholder="Por definir" value={f.precio_anual} onChange={(e) => set('precio_anual', e.target.value)} /></label>
      </div>
      <label className="field">Nota visible con el precio (por ejemplo, si incluye implementación o capacitación)<input className="input" maxLength={300} value={f.nota} onChange={(e) => set('nota', e.target.value)} /></label>
      <div>
        <div className="ic-adm-label">Secciones incluidas <span className="ic-req" aria-hidden="true">*</span></div>
        <div className="ic-adm-checks">
          {Object.entries(SECCIONES).map(([k, label]) => (
            <label key={k} className="ic-adm-check">
              <input type="checkbox" checked={f.secciones.includes(k)} onChange={(e) => set('secciones', Object.keys(SECCIONES).filter((s) => (s === k ? e.target.checked : f.secciones.includes(s))))} />{label}
            </label>
          ))}
        </div>
      </div>
      {cambiaSecc && p.empresas > 0 && (
        <label className="ic-adm-apply">
          <input type="checkbox" checked={f.aplicar} onChange={(e) => set('aplicar', e.target.checked)} />
          <span>Aplicar también a las {p.empresas} empresa(s) con este paquete. Reemplaza sus secciones, incluidas las que personalizaste empresa por empresa.</span>
        </label>
      )}
      <div className="ic-row-wrap ic-row-10">
        <button className="btn btn-secondary" disabled={busy || f.nombre.trim().length < 2 || !f.secciones.length}><Ico i={Save} />{busy ? 'Guardando…' : 'Guardar paquete'}</button>
        <span className="ic-sm">Publicado hoy: {precio(p.precio_mensual)}{p.precio_mensual != null ? ' + IVA al mes' : ''}{p.precio_anual != null ? ` · ${fmtPrecio(p.precio_anual)} + IVA al año` : ''} · {p.empresas} empresa(s)</span>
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
  React.useEffect(() => { loadDet().catch((x) => flash('No se pudieron cargar los usuarios: ' + x.message, 'error')); }, [loadDet, flash]);
  const save = async (body, msg) => { try { await call('/api/admin/empresas/' + e.id, { method: 'PATCH', body: JSON.stringify(body) }); await reload(); flash(msg); } catch (x) { flash('No se pudo guardar: ' + x.message, 'error'); } };
  const toggle = (k, on) => save({ secciones: Object.keys(SECCIONES).filter((s) => (s === k ? on : e.secciones.includes(s))) }, on ? 'Sección activada' : 'Sección desactivada');
  return (
    <div className="ic-adm-panel">
      <div>
        <Kicker>Secciones de {e.nombre}{custom ? ' · personalizado' : ''}</Kicker>
        <div className="ic-adm-checks is-wide ic-mt8">
          {Object.entries(SECCIONES).map(([k, label]) => (
            <label key={k} className="ic-adm-check">
              <input type="checkbox" checked={e.secciones.includes(k)} onChange={(ev) => toggle(k, ev.target.checked)} />{label}
            </label>
          ))}
        </div>
        <div className="ic-invite-form ic-mt12">
          <label className="field">Paquete base (plantilla)
            <select className="input" value={tpl} onChange={(ev) => setTpl(ev.target.value)}>{planes.map((p) => <option key={p.id} value={p.id}>{p.nombre} · {p.secciones.length} secciones</option>)}</select>
          </label>
          <button className="btn btn-secondary" onClick={() => save({ plan_id: tpl }, 'Paquete aplicado a ' + e.nombre)}>Aplicar a esta empresa</button>
          <span className="ic-sm">Reemplaza las secciones de esta empresa por las del paquete. No afecta a otras.</span>
        </div>
      </div>
      <div>
        <Kicker>Invitar a esta empresa</Kicker>
        <div className="ic-mt8"><InviteForm flash={flash} onCreate={(b) => call(`/api/admin/empresas/${e.id}/invitar`, { method: 'POST', body: JSON.stringify(b) }).then((r) => { loadDet(); return r; })} /></div>
      </div>
      {det && (<div>
        <Kicker>Usuarios ({det.usuarios.length}) e invitaciones ({det.invitaciones.length})</Kicker>
        {det.usuarios.map((u) => <div key={u.id} className="ic-adm-line">{u.nombre} · {u.email} · {ROLES[u.rol]}{!u.activo && ' · inactivo'}</div>)}
        {det.invitaciones.map((i) => <div key={i.id} className="ic-adm-line ic-mute">Pendiente: {i.email || 'sin correo'} · {ROLES[i.rol]} · vence {new Date(i.expira).toLocaleDateString('es-MX')}</div>)}
      </div>)}
    </div>
  );
}

export default function Admin() {
  const [d, setD] = React.useState(null);
  const [open, setOpen] = React.useState(null);
  const [nueva, setNueva] = React.useState({ nombre: '', plan_id: 'basico', adminEmail: '' });
  const [link, setLink] = React.useState('');
  const [confirm, setConfirm] = React.useState(null);
  const [err, setErr] = React.useState('');
  const [aviso, flash, cerrarAviso] = useAvisos();
  const reload = React.useCallback(() => call('/api/admin/empresas').then(setD), []);
  const cargar = React.useCallback(() => { setErr(''); reload().catch((e) => setErr(e.message)); }, [reload]);
  React.useEffect(() => { cargar(); }, [cargar]);

  const crear = async (ev) => {
    ev.preventDefault(); setLink('');
    try { const r = await call('/api/admin/empresas', { method: 'POST', body: JSON.stringify(nueva) }); setLink(r.link); setNueva({ nombre: '', plan_id: nueva.plan_id, adminEmail: '' }); reload(); flash('Empresa creada'); }
    catch (e) { flash('No se pudo crear la empresa: ' + e.message, 'error'); }
  };
  const patchEmpresa = async (id, body, msg) => { try { await call('/api/admin/empresas/' + id, { method: 'PATCH', body: JSON.stringify(body) }); await reload(); flash(msg); } catch (e) { flash('No se pudo guardar: ' + e.message, 'error'); } };
  const entrar = async (id) => { try { await call('/api/admin/entrar', { method: 'POST', body: JSON.stringify({ empresa_id: id }) }); window.location.href = '/app'; } catch (e) { flash('No se pudo entrar: ' + e.message, 'error'); } };
  const logout = async () => { try { await fetch('/api/login', { method: 'DELETE' }); } finally { window.location.href = '/'; } };

  return (
    <div className="ic-adm">
      <header className="ic-head ic-adm-head">
        <Logo height={44} />
        <span className="ic-login-product">InfraControl 360 · Superadmin</span>
        <div className="ic-grow" />
        <ThemeToggle />
        <button className="btn btn-secondary" onClick={logout}>Salir</button>
      </header>
      <main className="ic-main ic-adm-main">
        <PageHead title="Administración de empresas" sub="Paquetes y precios, altas, pruebas gratis, secciones habilitadas y accesos" />
        {err ? <ErrorState mensaje={'No se pudo cargar la administración. ' + err} onReintentar={cargar} /> : !d ? <LoadingState etiqueta="Cargando empresas" /> : (<>
          <Card className="ic-panel">
            <Kicker>Paquetes y precios</Kicker>
            <p className="ic-adm-intro">Precios en pesos mexicanos, antes de IVA; la página pública los muestra con "+ IVA". Deja un precio vacío para que diga "Precio por definir".</p>
            <div className="ic-stack ic-gap12">{d.planes.map((p) => <PlanEditor key={p.id} p={p} reload={reload} flash={flash} />)}</div>
          </Card>
          <Card className="ic-panel">
            <Kicker>Nueva empresa</Kicker>
            <form onSubmit={crear} className="ic-invite-form ic-mt8">
              <div className="field ic-flex-220"><label htmlFor="ne-nombre">Nombre <span className="ic-req" aria-hidden="true">*</span></label><input id="ne-nombre" className="input" required aria-required="true" value={nueva.nombre} onChange={(e) => setNueva({ ...nueva, nombre: e.target.value })} /></div>
              <label className="field">Paquete base<select className="input" value={nueva.plan_id} onChange={(e) => setNueva({ ...nueva, plan_id: e.target.value })}>{d.planes.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select></label>
              <label className="field ic-flex-220">Correo del administrador (opcional)<input className="input" type="email" value={nueva.adminEmail} onChange={(e) => setNueva({ ...nueva, adminEmail: e.target.value })} /></label>
              <button className="btn btn-primary" disabled={nueva.nombre.trim().length < 2}><Ico i={Building} />Crear y generar invitación</button>
            </form>
            {link && <div role="status" className="ic-invite-link">
              <div className="ic-text ic-full">Enlace para el administrador (un solo uso, 7 días). Solo se muestra ahora:</div>
              <input readOnly className="input" aria-label="Enlace de invitación" value={link} onFocus={(e) => e.target.select()} className="input ic-invite-link-input" />
            </div>}
          </Card>
          <AdminPruebas flash={flash} />
          <Card className="ic-panel ic-xscroll">
            <Kicker>Empresas ({d.empresas.length})</Kicker>
            <table className="table ic-adm-table ic-mt8">
              <thead><tr><th scope="col">Empresa</th><th scope="col">Secciones</th><th scope="col">Cobro</th><th scope="col">Usuarios</th><th scope="col">Hallazgos</th><th scope="col">Estado</th><th scope="col"><span className="ic-sr">Acciones</span></th></tr></thead>
              <tbody>{d.empresas.map((e) => (<React.Fragment key={e.id}>
                <tr>
                  <td><b>{e.nombre}</b></td>
                  <td>{e.secciones.length} de {Object.keys(SECCIONES).length}<div className="ic-sm">Base: {d.planes.find((p) => p.id === e.plan_id)?.nombre}</div></td>
                  <td>{e.suscripcion_estado ? (COBRO[e.suscripcion_estado] || e.suscripcion_estado) : e.prueba_vence ? `Prueba gratis ${new Date(e.prueba_vence) > new Date() ? 'hasta' : 'vencida el'} ${new Date(e.prueba_vence).toLocaleDateString('es-MX')}` : 'Sin suscripción'}{e.suscripcion_intervalo && <div className="ic-sm">{e.suscripcion_intervalo}{e.suscripcion_cancela_al_vencer ? ' · cancela al vencer' : ''}</div>}</td>
                  <td>{e.usuarios}</td><td>{e.hallazgos}</td>
                  <td>{e.activa ? 'Activa' : 'Suspendida'}</td>
                  <td className="ic-adm-actions">
                    <button className="btn btn-secondary" disabled={!e.activa} title={e.activa ? '' : 'Reactiva la empresa para entrar'} onClick={() => entrar(e.id)}><Ico i={LogIn} />Entrar</button>{' '}
                    <button className="btn btn-secondary" aria-expanded={open === e.id} onClick={() => setOpen(open === e.id ? null : e.id)}><Ico i={Settings2} />{open === e.id ? 'Cerrar' : 'Gestionar'}</button>{' '}
                    <button className="btn btn-secondary" onClick={() => e.activa ? setConfirm(e) : patchEmpresa(e.id, { activa: true }, 'Empresa reactivada')}>{e.activa ? 'Suspender' : 'Reactivar'}</button>
                  </td>
                </tr>
                {open === e.id && <tr><td colSpan={7} className="ic-p0"><EmpresaPanel e={e} planes={d.planes} reload={reload} flash={flash} /></td></tr>}
              </React.Fragment>))}</tbody>
            </table>
          </Card>
        </>)}
      </main>
      {confirm && <Dialog title="Suspender empresa" onCancel={() => setConfirm(null)} onOk={() => { patchEmpresa(confirm.id, { activa: false }, 'Empresa suspendida'); setConfirm(null); }} okLabel="Suspender"><p className="ic-m0 ic-text">¿Suspender a {confirm.nombre}? Sus usuarios no podrán entrar hasta que la reactives. No se borra ningún dato.</p></Dialog>}
      <Toast aviso={aviso} onClose={cerrarAviso} />
    </div>
  );
}
