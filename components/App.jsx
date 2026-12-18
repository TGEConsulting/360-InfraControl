'use client';
import React from 'react';
import { LogoMark } from './Logo';
import { Icon, Corners, mix, Dialog } from './ui';
import { Dashboard, Plan, Kanban, Tickets, Indicadores, Contratistas } from './screens';
import { Detalle, Orden, Nuevo, otOf } from './screens2';
import { ImportModal } from './ImportModal';
import { Team } from './Team';
import { Suscripcion } from './Suscripcion';
import { useTheme } from './ThemeToggle';
import { ROLES, SECCIONES, REGLAS } from '@/lib/plans';

const NAV = [
  ['Operación', [
    ['dashboard', 'Dashboard', 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z'],
    ['plan', 'Plan de Infraestructura', 'M9 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3M8 11h8M8 15h6M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z'],
    ['kanban', 'Tablero Kanban', 'M3 4h5v16H3zM10 4h5v10h-5zM17 4h4v13h-4z'],
    ['tickets', 'Tickets', 'M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4zM13 6v12'],
    ['orden', 'Órdenes de Trabajo', 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2-2z'],
  ]],
  ['Análisis', [
    ['indicadores', 'Indicadores', 'M3 3v18h18M7 15l4-5 3 3 5-7'],
    ['contratistas', 'Contratistas PIE', 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13A4 4 0 0 1 16 11'],
  ]],
];
const CRUMB = { equipo: 'Equipo y accesos', suscripcion: 'Suscripción', dashboard: 'Dashboard', plan: 'Plan de Infraestructura', kanban: 'Tablero Kanban', tickets: 'Tickets', nuevo: 'Nuevo Hallazgo', indicadores: 'Indicadores', contratistas: 'Contratistas PIE' };
const sectionLabel = { fontSize: 12, letterSpacing: '.12em', textTransform: 'uppercase', color: mix(72) };
const navBase = { display: 'flex', alignItems: 'center', gap: 11, padding: '9px 16px', fontFamily: 'var(--font-heading)', fontWeight: 600, fontSize: 14.5, letterSpacing: '.01em', cursor: 'pointer', borderLeft: '2px solid transparent', background: 'none', border: 0, borderLeftWidth: 2, borderLeftStyle: 'solid', width: '100%', textAlign: 'left' };

async function api(path, opts) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Sesión expirada'); }
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || res.statusText);
  return res.json();
}

// Carga los datos de una sección desde su endpoint (el servidor responde 403 si la sección no está contratada).
function Remote({ path, dep, children }) {
  const [st, setSt] = React.useState({ d: null, e: '' });
  React.useEffect(() => {
    let vivo = true;
    api(path).then((d) => vivo && setSt({ d, e: '' })).catch((e) => vivo && setSt({ d: null, e: e.message }));
    return () => { vivo = false; };
  }, [path, dep]);
  if (st.e) return <NoIncluida msg={st.e} />;
  if (!st.d) return <div style={{ padding: 40, color: mix(72) }}>Cargando…</div>;
  return children(st.d);
}
const NoIncluida = ({ msg = 'Esta sección no está incluida en el paquete de tu empresa.' }) => (
  <section className="ic-screen" style={{ padding: '40px 28px', maxWidth: 720 }}>
    <h3 style={{ marginTop: 0 }}>Sección no disponible</h3>
    <p style={{ color: mix(72), fontSize: 14 }}>{msg} Para activarla, pide a TGE Consulting un cambio de paquete.</p>
  </section>
);

export default function App() {
  const [R, setR] = React.useState(null);
  const [me, setMe] = React.useState(null);
  const [route, setRoute] = React.useState('dashboard');
  const [theme, toggleTheme] = useTheme();
  const [selId, setSelId] = React.useState(null);
  const [filter, setFilter] = React.useState('todos');
  const [query, setQuery] = React.useState('');
  const [importOpen, setImportOpen] = React.useState(false);
  const [dlg, setDlg] = React.useState(null);
  const [toast, setToast] = React.useState('');
  const [navOpen, setNavOpen] = React.useState(false);
  const [error, setError] = React.useState('');
  const timer = React.useRef(null);

  const flash = React.useCallback((m) => { setToast(m); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(''), 4200); }, []);
  // Regreso de Stripe Checkout: el webhook es quien activa la suscripción; aquí solo se avisa.
  React.useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('suscripcion');
    if (!q) return;
    setRoute('suscripcion');
    flash(q === 'ok' ? 'Pago recibido. La suscripción se activa en cuanto Stripe la confirme.' : 'Pago cancelado. No se hizo ningún cargo.');
    window.history.replaceState(null, '', '/app');
  }, [flash]);
  React.useEffect(() => {
    api('/api/me').then((m) => {
      if (m.viaSuper && !m.empresa) { window.location.href = '/admin'; return; }
      setMe(m);
      // Sin ninguna sección de hallazgos contratada no se piden datos (el servidor respondería 403).
      return !m.empresa.suspendida && REGLAS.verHallazgos(m.empresa.secciones) ? api('/api/hallazgos').then(setR) : setR([]);
    }).catch((e) => setError(e.message));
  }, []);

  if (error) return <div style={{ padding: 40 }}>No se pudo cargar la base de datos: {error}</div>;
  if (!R || !me) return <div style={{ padding: 40, color: mix(72) }}>Cargando InfraControl 360…</div>;

  const has = (k) => me.empresa.secciones.includes(k);
  const go = (r) => { setRoute(r); setNavOpen(false); };
  const canCreate = me.perms.crear && REGLAS.crearHallazgo(me.empresa.secciones);
  // Rutas de secciones no contratadas muestran un aviso; el servidor también las bloquea.
  const permitida = (r) => (r in SECCIONES ? has(r) : ['detalle', 'nuevo'].includes(r) ? REGLAS.verHallazgos(me.empresa.secciones) && (r !== 'nuevo' || canCreate) : true);
  const selR = R.find((x) => x.id === selId) || R[0];
  const openTicket = (id) => { setSelId(id); setRoute('detalle'); };

  // Actualización optimista + persistencia en Neon
  const patch = async (id, changes, msg) => {
    const prev = R;
    setR((rs) => rs.map((r) => (r.id === id ? { ...r, ...changes } : r)));
    try { const saved = await api('/api/hallazgos/' + id, { method: 'PATCH', body: JSON.stringify(changes) }); setR((rs) => rs.map((r) => (r.id === id ? saved : r))); if (msg) flash(msg); }
    catch (e) { setR(prev); flash('No se pudo guardar: ' + e.message); }
  };
  const actions = {
    setStatus: (id, estatus, msg) => {
      const r = R.find((x) => x.id === id); let checklist = r.checklist;
      const validacion = estatus === 'Cerrado' ? { estado: 'Aprobada', motivo: '' } : r.validacion;
      // El checklist solo viaja si la empresa tiene Órdenes de Trabajo (el servidor lo rechaza si no).
      if (!has('orden') || !checklist) { patch(id, { estatus, validacion }, msg); return; }
      if (estatus === 'Cerrado') checklist = checklist.map((x) => ({ ...x, done: true }));
      if (estatus === 'Abierto') checklist = checklist.map((x) => ({ ...x, done: false }));
      patch(id, { estatus, checklist, validacion }, msg);
    },
    toggleCheck: (id, i) => { const r = R.find((x) => x.id === id); patch(id, { checklist: r.checklist.map((c, k) => (k === i ? { ...c, done: !c.done } : c)) }); },
    setPrio: (id, prio) => patch(id, { prio }, 'Prioridad actualizada a ' + prio),
    addComment: (id, text) => { const r = R.find((x) => x.id === id); patch(id, { comments: [...r.comments, { text, user: me.user.nombre, time: 'ahora' }] }); },
    reject: (id) => setDlg({ kind: 'reject', id }),
    doReject: (id, m) => { if (m && m.trim()) patch(id, { estatus: 'En proceso', validacion: { estado: 'Rechazada', motivo: m.trim() } }, 'Validación rechazada — OT regresada a En ejecución'); },
  };
  const create = async (h) => {
    try { const [rec] = await api('/api/hallazgos', { method: 'POST', body: JSON.stringify({ hallazgo: h }) }); setR((rs) => [...rs, rec]); setSelId(rec.id); setRoute('detalle'); flash('Hallazgo creado — Ticket y Orden de Trabajo generados'); }
    catch (e) { flash('No se pudo crear: ' + e.message); }
  };
  const doImport = async (rows) => {
    try { const out = await api('/api/hallazgos', { method: 'POST', body: JSON.stringify({ hallazgos: rows }) }); setR((rs) => [...rs, ...out]); setImportOpen(false); flash(out.length + ' hallazgos importados con folio consecutivo del sistema'); }
    catch (e) { flash('No se pudo importar: ' + e.message); }
  };
  const exitEmpresa = async () => { try { await fetch('/api/admin/entrar', { method: 'DELETE' }); } finally { window.location.href = '/admin'; } };
  const logout = async () => { try { await fetch('/api/login', { method: 'DELETE' }); } finally { window.location.href = '/'; } };
  // Suscripción vencida (cancelada o sin pagar): sin acceso a los datos hasta renovar; el administrador ve la pantalla de pago.
  if (me.empresa.suspendida) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--color-bg)', color: 'var(--color-text)', fontFamily: 'var(--font-body)' }}>
        <header style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px clamp(14px,3vw,28px)', borderBottom: '1px solid var(--color-divider)' }}>
          <LogoMark size={34} /><b style={{ fontFamily: 'var(--font-heading)' }}>{me.empresa.nombre}</b><div style={{ flex: 1 }} />
          <button className="btn btn-secondary" onClick={logout}>Salir</button>
        </header>
        <div role="alert" style={{ margin: 'clamp(14px,3vw,28px)', padding: 16, border: '1px solid var(--err)', background: 'var(--err-bg)', color: 'var(--err)', fontSize: 14 }}>
          La suscripción de {me.empresa.nombre} no está vigente. Tus datos se conservan; se restablece el acceso en cuanto se renueve el pago.
          {!me.perms.usuarios && ' Pide a un administrador de tu empresa que la renueve.'}
        </div>
        {me.perms.usuarios && <Suscripcion flash={flash} />}
        {toast && <div role="status" style={{ position: 'fixed', bottom: 24, right: 24, left: 24, maxWidth: 380, zIndex: 60, background: 'var(--color-accent-700)', color: '#fff', padding: '12px 18px', fontSize: 13.5 }}>{toast}</div>}
      </div>
    );
  }

  const q = query.toLowerCase();
  const view = R.filter((t) => {
    const mF = filter === 'todos' || (filter === 'abiertos' && t.estatus === 'Abierto') || (filter === 'proceso' && t.estatus === 'En proceso') || (filter === 'cerrados' && t.estatus === 'Cerrado');
    return mF && (!q || [t.id, t.area, t.edificio, t.categoria, t.desc, t.ejecutor, t.norma, t.prio].join(' ').toLowerCase().includes(q));
  });
  const nextNum = R.reduce((m, r) => Math.max(m, parseInt(String(r.id).slice(-6), 10)), 0);
  const active = route === 'detalle' ? 'plan' : route;
  const crumb = route === 'detalle' ? selR?.id : route === 'orden' ? (selR ? otOf(selR) : '') : CRUMB[route];

  return (
    <div className="ic-shell" style={{ display: 'flex', minHeight: '100vh', background: 'var(--color-bg)', color: 'var(--color-text)', fontFamily: 'var(--font-body)' }}>
      {navOpen && <button className="ic-scrim" aria-label="Cerrar menú" onClick={() => setNavOpen(false)} />}
      <aside className={'ic-side' + (navOpen ? ' open' : '')} style={{ width: 250, flex: 'none', background: 'var(--ic-sidebar)', borderRight: '1px solid var(--color-divider)', display: 'flex', flexDirection: 'column', position: 'sticky', top: 0, height: '100vh' }}>
        <div style={{ padding: '18px 16px 14px', borderBottom: '1px solid var(--color-divider)', display: 'flex', alignItems: 'center', gap: 11 }}>
          <LogoMark size={36} style={{ flex: 'none' }} />
          <div style={{ lineHeight: 1.1 }}>
            <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 600, fontSize: 16, letterSpacing: '.01em' }}>InfraControl 360</div>
            <div style={{ fontSize: 12, letterSpacing: '.06em', textTransform: 'uppercase', color: mix(72) }}>{me.empresa.nombre}</div>
          </div>
        </div>
        <nav className="ic-scroll" style={{ flex: 1, overflowY: 'auto', padding: '10px 0', display: 'flex', flexDirection: 'column', gap: 1 }}>
          {NAV.map(([sec, items]) => [sec, items.filter(([k]) => k === 'dashboard' || me.empresa.secciones.includes(k === 'orden' ? 'orden' : k))]).filter(([, items]) => items.length).map(([sec, items]) => (<React.Fragment key={sec}>
            <div style={{ ...sectionLabel, padding: '8px 16px 4px' }}>{sec}</div>
            {items.map(([k, label, d]) => {
              const on = active === k;
              return (<button key={k} className="ic-hover" aria-current={on ? 'page' : undefined} onClick={() => go(k)}
                style={{ ...navBase, color: on ? 'var(--color-accent-text)' : mix(78), background: on ? 'color-mix(in srgb,var(--color-accent) 13%,transparent)' : 'none', borderLeftColor: on ? 'var(--color-accent)' : 'transparent' }}>
                <Icon d={d} size={17} sw={1.5} /><span>{label}</span></button>);
            })}
          </React.Fragment>))}
          {me.perms.usuarios && (<>
            <div style={{ ...sectionLabel, padding: '12px 16px 4px' }}>Administración</div>
            <button className="ic-hover" aria-current={active === 'equipo' ? 'page' : undefined} onClick={() => go('equipo')} style={{ ...navBase, color: active === 'equipo' ? 'var(--color-accent-text)' : mix(78), background: active === 'equipo' ? 'color-mix(in srgb,var(--color-accent) 13%,transparent)' : 'none', borderLeftColor: active === 'equipo' ? 'var(--color-accent)' : 'transparent' }}><Icon d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13A4 4 0 0 1 16 11" size={17} sw={1.5} /><span>Equipo y accesos</span></button>
            <button className="ic-hover" aria-current={active === 'suscripcion' ? 'page' : undefined} onClick={() => go('suscripcion')} style={{ ...navBase, color: active === 'suscripcion' ? 'var(--color-accent-text)' : mix(78), background: active === 'suscripcion' ? 'color-mix(in srgb,var(--color-accent) 13%,transparent)' : 'none', borderLeftColor: active === 'suscripcion' ? 'var(--color-accent)' : 'transparent' }}><Icon d="M2 7h20v12H2zM2 11h20M6 15h4" size={17} sw={1.5} /><span>Suscripción</span></button>
          </>)}
        </nav>
        <div style={{ padding: '12px 16px', borderTop: '1px solid var(--color-divider)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="ic-avatar" style={{ width: 32, height: 32, borderRadius: '50%', display: 'grid', placeItems: 'center', fontFamily: 'var(--font-heading)', fontWeight: 600, fontSize: 13, flex: 'none' }}>{me.user.nombre.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}</div>
          <div style={{ lineHeight: 1.15, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{me.user.nombre}</div>
            <div style={{ fontSize: 12, color: mix(72) }}>{ROLES[me.user.rol]}</div>
          </div>
        </div>
      </aside>

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        {me.viaSuper && (
          <div role="status" style={{ background: 'var(--color-accent-700)', color: '#fff', padding: '7px 24px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span>Modo superadmin · trabajando dentro de <b>{me.empresa.nombre}</b> ({me.empresa.plan})</span>
            <button className="btn btn-secondary" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.6)', padding: '3px 12px' }} onClick={exitEmpresa}>Volver al panel</button>
          </div>
        )}
        <header className="ic-head" style={{ position: 'sticky', top: 0, zIndex: 20, background: 'color-mix(in srgb,var(--color-bg) 90%,transparent)', backdropFilter: 'blur(8px)', borderBottom: '1px solid var(--color-divider)', display: 'flex', alignItems: 'center', gap: 16, padding: '11px 24px' }}>
          <button className="btn btn-secondary btn-icon ic-menu-btn" aria-label="Abrir menú" onClick={() => setNavOpen(true)}><Icon d="M4 6h16M4 12h16M4 18h16" size={18} /></button>
          <div className="ic-crumb" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: mix(72) }}>
            <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 600 }}>{me.empresa.nombre}</span>
            {['detalle', 'orden'].includes(route) && (<><span style={{ opacity: 0.5 }}>/</span><span style={{ color: 'var(--color-text)', fontFamily: 'var(--font-heading)', fontWeight: 600 }}>{crumb}</span></>)}
          </div>
          <div className="ic-search" style={{ flex: 1, maxWidth: 420, marginLeft: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--color-surface)', border: '1px solid var(--color-divider)', padding: '8px 11px' }}>
              <Icon d="M21 21l-4.3-4.3M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z" style={{ color: mix(72), flex: 'none' }} />
              <input aria-label="Buscar" placeholder="Buscar ticket, área, equipo, norma…" value={query} onChange={(e) => setQuery(e.target.value)} onFocus={() => { if (!['plan', 'tickets'].includes(route) && (has('plan') || has('tickets'))) go(has('plan') ? 'plan' : 'tickets'); }} style={{ border: 0, background: 'transparent', outline: 'none', font: 'inherit', fontSize: 13, color: 'var(--color-text)', width: '100%', padding: '4px 0' }} />
            </div>
          </div>
          <div style={{ flex: 1 }} />
          {canCreate && <button className="btn btn-primary" aria-label="Nuevo Hallazgo" onClick={() => go('nuevo')}><Icon d="M12 5v14M5 12h14" sw={1.8} /><span className="t">Nuevo Hallazgo</span></button>}
          <button className="btn btn-secondary" onClick={logout}>Salir</button>
          <button className="btn btn-secondary btn-icon" onClick={toggleTheme} title="Cambiar tema" aria-label="Cambiar tema">
            <Icon size={17} d={theme === 'dark' ? 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4' : 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z'} />
          </button>
        </header>

        <main className="ic-scroll ic-main" style={{ flex: 1, overflowY: 'auto' }}>
          {!permitida(route) && <NoIncluida />}
          {route === 'dashboard' && <Dashboard R={R} go={go} />}
          {permitida(route) && (<>
            {route === 'plan' && <Plan R={R} view={view} filter={filter} setFilter={setFilter} openTicket={openTicket} go={go} openImport={() => setImportOpen(true)} canCreate={canCreate} canImport={has('importar')} />}
            {route === 'kanban' && <Kanban R={R} openTicket={openTicket} setStatus={actions.setStatus} />}
            {route === 'tickets' && <Tickets view={view} openTicket={openTicket} />}
            {route === 'detalle' && selR && <Detalle key={selR.id} r={selR} go={go} actions={actions} conOrden={has('orden')} />}
            {route === 'orden' && selR && <Orden r={selR} go={go} actions={actions} />}
            {route === 'nuevo' && <Nuevo go={go} onCreate={create} />}
            {route === 'indicadores' && <Remote path="/api/indicadores" dep={R}>{(d) => <Indicadores d={d} />}</Remote>}
            {route === 'contratistas' && <Remote path="/api/contratistas" dep={R}>{(d) => <Contratistas d={d} />}</Remote>}
          </>)}
          {route === 'equipo' && me.perms.usuarios && <Team me={me} flash={flash} />}
          {route === 'suscripcion' && me.perms.usuarios && <Suscripcion flash={flash} />}
          {dlg?.kind === 'reject' && <Dialog title="Rechazar validación" onCancel={() => setDlg(null)} onOk={() => { actions.doReject(dlg.id, dlg.text); setDlg(null); }} okLabel="Rechazar" okDisabled={!dlg.text?.trim()}><label className="field" style={{ fontSize: 13 }}>Motivo de rechazo de la validación<textarea className="input" autoFocus rows={3} value={dlg.text || ''} onChange={(e) => setDlg({ ...dlg, text: e.target.value })} /></label></Dialog>}
          {importOpen && <ImportModal nextNum={nextNum} onClose={() => setImportOpen(false)} onImport={doImport} flash={flash} />}
          {toast && (
            <div role="status" className="ic-screen" style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 60, background: 'var(--color-accent-700)', color: '#fff', padding: '12px 18px', boxShadow: 'var(--shadow-lg)', display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, fontFamily: 'var(--font-heading)', fontWeight: 600, maxWidth: 380 }}>
              <Icon d="M20 6 9 17l-5-5" size={18} sw={2} style={{ flex: 'none' }} />{toast}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
