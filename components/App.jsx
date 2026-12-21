'use client';
import React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ChartLine, ClipboardList, CreditCard, LayoutDashboard, Lock, Menu, Moon, Plus, Search, SearchX, SquareKanban, Sun, Ticket, Users, Wrench } from 'lucide-react';
import { LogoMark } from './Logo';
import { Ico, Dialog, useFocusTrap } from './ui';
import { LoadingState, EmptyState, ErrorState, Toast, useAvisos } from './estados';
import { Dashboard, Plan, Kanban, Tickets, Indicadores, Contratistas } from './screens';
import { Detalle, Orden, Nuevo, otOf } from './screens2';
import { ImportModal } from './ImportModal';
import { Team } from './Team';
import { Suscripcion } from './Suscripcion';
import { BannerPrueba, PruebaVencida } from './Prueba';
import { useTheme } from './ThemeToggle';
import { ROLES, SECCIONES, REGLAS } from '@/lib/plans';

const NAV = [
  ['Operación', [
    ['dashboard', 'Dashboard', LayoutDashboard],
    ['plan', 'Plan de Infraestructura', ClipboardList],
    ['kanban', 'Tablero Kanban', SquareKanban],
    ['tickets', 'Tickets', Ticket],
    ['orden', 'Órdenes de Trabajo', Wrench],
  ]],
  ['Análisis', [
    ['indicadores', 'Indicadores', ChartLine],
    ['contratistas', 'Contratistas PIE', Users],
  ]],
];
const CRUMB = { equipo: 'Equipo y accesos', suscripcion: 'Suscripción', dashboard: 'Dashboard', plan: 'Plan de Infraestructura', kanban: 'Tablero Kanban', tickets: 'Tickets', nuevo: 'Nuevo Hallazgo', indicadores: 'Indicadores', contratistas: 'Contratistas PIE' };

// ───── Direcciones: cada pantalla tiene la suya (Atrás, recargar y compartir enlace funcionan).
// /app · /app/plan · /app/kanban · /app/tickets · /app/orden · /app/indicadores · /app/contratistas
// /app/nuevo · /app/equipo · /app/suscripcion · /app/hallazgo/<folio> · /app/hallazgo/<folio>/orden
const SIMPLES = ['plan', 'kanban', 'tickets', 'orden', 'indicadores', 'contratistas', 'nuevo', 'equipo', 'suscripcion'];
export function rutaDe(pathname) {
  const seg = (pathname || '').replace(/^\/app\/?/, '').split('/').filter(Boolean).map((s) => { try { return decodeURIComponent(s); } catch { return s; } });
  if (!seg.length) return { route: 'dashboard' };
  if (seg[0] === 'hallazgo' && seg[1] && !seg[2]) return { route: 'detalle', id: seg[1] };
  if (seg[0] === 'hallazgo' && seg[1] && seg[2] === 'orden' && !seg[3]) return { route: 'orden', id: seg[1] };
  if (seg.length === 1 && SIMPLES.includes(seg[0])) return { route: seg[0] };
  return { route: 'no-existe' };
}
export function direccionDe(route, id) {
  if (route === 'dashboard') return '/app';
  if (route === 'detalle' && id) return '/app/hallazgo/' + encodeURIComponent(id);
  if (route === 'orden' && id) return '/app/hallazgo/' + encodeURIComponent(id) + '/orden';
  return '/app/' + route;
}

class ApiError extends Error { constructor(msg, status) { super(msg); this.status = status; } }
async function api(path, opts) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  if (res.status === 401) { window.location.href = '/login'; throw new ApiError('Sesión expirada', 401); }
  if (!res.ok) throw new ApiError((await res.json().catch(() => ({}))).error || res.statusText, res.status);
  return res.json();
}

// Carga los datos de una sección desde su endpoint (el servidor responde 403 si la sección no está contratada).
function Remote({ path, dep, children }) {
  const [st, setSt] = React.useState({ d: null, e: null });
  const [intento, setIntento] = React.useState(0);
  React.useEffect(() => {
    let vivo = true;
    setSt({ d: null, e: null });
    api(path).then((d) => vivo && setSt({ d, e: null })).catch((e) => vivo && setSt({ d: null, e }));
    return () => { vivo = false; };
  }, [path, dep, intento]);
  if (st.e?.status === 403) return <NoIncluida msg={st.e.message} />;
  if (st.e) return <section className="ic-screen ic-page"><ErrorState mensaje={'No se pudieron cargar los datos. ' + st.e.message} onReintentar={() => setIntento((n) => n + 1)} /></section>;
  if (!st.d) return <section className="ic-screen ic-page"><LoadingState forma="tablero" /></section>;
  return children(st.d);
}
const NoIncluida = ({ msg = 'Esta sección no está incluida en el paquete de tu empresa.' }) => (
  <section className="ic-screen ic-page ic-w-720">
    <EmptyState icono={<Lock size={40} strokeWidth={1.5} />} titulo="Sección no disponible" descripcion={`${msg} Para activarla, pide a TGE Consulting un cambio de paquete.`} />
  </section>
);
const NoExiste = ({ go, titulo = 'Esta pantalla no existe', descripcion = 'La dirección no corresponde a ninguna pantalla de InfraControl 360.' }) => (
  <section className="ic-screen ic-page ic-w-720">
    <EmptyState icono={<SearchX size={40} strokeWidth={1.5} />} titulo={titulo} descripcion={descripcion} accion={<button className="btn btn-secondary" onClick={() => go('dashboard')}>Ir al Dashboard</button>} />
  </section>
);

export default function App() {
  const pathname = usePathname();
  const router = useRouter();
  const { route, id: rutaId } = rutaDe(pathname);
  const [R, setR] = React.useState(null);
  const [me, setMe] = React.useState(null);
  const [theme, toggleTheme] = useTheme();
  const [filter, setFilter] = React.useState('todos');
  const [query, setQuery] = React.useState('');
  const [importOpen, setImportOpen] = React.useState(false);
  const [dlg, setDlg] = React.useState(null);
  const [navOpen, setNavOpen] = React.useState(false);
  const [error, setError] = React.useState('');
  const [carga, setCarga] = React.useState(0);
  const [aviso, flash, cerrarAviso] = useAvisos();
  const side = React.useRef(null);
  // En celular el menú lateral es una ventana: retiene el foco, se cierra con Esc y devuelve el foco al botón.
  useFocusTrap(side, () => setNavOpen(false), navOpen);

  // Regreso de Stripe Checkout (/app?suscripcion=…): el webhook es quien activa la suscripción; aquí solo se avisa.
  React.useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('suscripcion');
    if (!q) return;
    flash(q === 'ok' ? 'Pago recibido. La suscripción se activa en cuanto Stripe la confirme.' : 'Pago cancelado. No se hizo ningún cargo.');
    router.replace('/app/suscripcion');
  }, [flash, router]);
  React.useEffect(() => {
    setError('');
    api('/api/me').then((m) => {
      if (m.viaSuper && !m.empresa) { window.location.href = '/admin'; return; }
      setMe(m);
      // Prueba gratis vencida: el servidor bloquea los datos, solo queda Suscripción.
      if (m.empresa.prueba?.vencida && !m.viaSuper) return setR([]);
      // Sin ninguna sección de hallazgos contratada no se piden datos (el servidor respondería 403).
      return REGLAS.verHallazgos(m.empresa.secciones) ? api('/api/hallazgos').then(setR) : setR([]);
    }).catch((e) => setError(e.message));
  }, [carga]);
  React.useEffect(() => { setNavOpen(false); }, [pathname]);

  if (error) return (
    <main className="ic-page ic-w-720 ic-center-page">
      <ErrorState mensaje={'No se pudo cargar la información de InfraControl 360. ' + error} onReintentar={() => setCarga((n) => n + 1)} />
    </main>
  );
  if (!R || !me) return (
    <main className="ic-page" aria-busy="true"><LoadingState etiqueta="Cargando InfraControl 360" forma="tablero" /></main>
  );

  const logout = async () => { try { await fetch('/api/login', { method: 'DELETE' }); } finally { window.location.href = '/'; } };
  if (me.empresa.prueba?.vencida && !me.viaSuper) return <PruebaVencida me={me} flash={flash} logout={logout} />;

  const has = (k) => me.empresa.secciones.includes(k);
  const canCreate = me.perms.crear && REGLAS.crearHallazgo(me.empresa.secciones);
  // Rutas de secciones no contratadas muestran un aviso; el servidor también las bloquea.
  const permitida = (r) => (r in SECCIONES ? has(r) : ['detalle', 'nuevo'].includes(r) ? REGLAS.verHallazgos(me.empresa.secciones) && (r !== 'nuevo' || canCreate) : true);
  const selR = rutaId ? R.find((x) => x.id === rutaId) : R[0];
  const go = (r, id) => router.push(direccionDe(r, id || (['detalle', 'orden'].includes(r) ? selR?.id : undefined)));
  const openTicket = (id) => go('detalle', id);

  // Actualización optimista + persistencia en Neon
  const patch = async (id, changes, msg) => {
    const prev = R;
    setR((rs) => rs.map((r) => (r.id === id ? { ...r, ...changes } : r)));
    try { const saved = await api('/api/hallazgos/' + id, { method: 'PATCH', body: JSON.stringify(changes) }); setR((rs) => rs.map((r) => (r.id === id ? saved : r))); if (msg) flash(msg); }
    catch (e) { setR(prev); flash('No se pudo guardar: ' + e.message, 'error'); }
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
    try { const [rec] = await api('/api/hallazgos', { method: 'POST', body: JSON.stringify({ hallazgo: h }) }); setR((rs) => [...rs, rec]); go('detalle', rec.id); flash('Hallazgo creado — Ticket y Orden de Trabajo generados'); }
    catch (e) { flash('No se pudo crear: ' + e.message, 'error'); }
  };
  const doImport = async (rows) => {
    try { const out = await api('/api/hallazgos', { method: 'POST', body: JSON.stringify({ hallazgos: rows }) }); setR((rs) => [...rs, ...out]); setImportOpen(false); flash(out.length + ' hallazgos importados con folio consecutivo del sistema'); }
    catch (e) { flash('No se pudo importar: ' + e.message, 'error'); }
  };
  const exitEmpresa = async () => { try { await fetch('/api/admin/entrar', { method: 'DELETE' }); } finally { window.location.href = '/admin'; } };

  const q = query.toLowerCase();
  const view = R.filter((t) => {
    const mF = filter === 'todos' || (filter === 'abiertos' && t.estatus === 'Abierto') || (filter === 'proceso' && t.estatus === 'En proceso') || (filter === 'cerrados' && t.estatus === 'Cerrado');
    return mF && (!q || [t.id, t.area, t.edificio, t.categoria, t.desc, t.ejecutor, t.norma, t.prio].join(' ').toLowerCase().includes(q));
  });
  const limpiarFiltros = () => { setFilter('todos'); setQuery(''); };
  const nextNum = R.reduce((m, r) => Math.max(m, parseInt(String(r.id).slice(-6), 10)), 0);
  const active = route === 'detalle' ? 'plan' : route;
  const crumb = route === 'detalle' ? selR?.id : route === 'orden' ? (selR ? otOf(selR) : '') : CRUMB[route];
  const navItem = (k, label, Icono) => {
    const on = active === k;
    return (<button key={k} className={'ic-hover ic-nav-item' + (on ? ' is-on' : '')} aria-current={on ? 'page' : undefined} onClick={() => go(k)}>
      <Ico i={Icono} size={20} /><span>{label}</span></button>);
  };
  const falta = (rutaId && !selR) || (['detalle', 'orden'].includes(route) && !selR);

  return (
    <div className="ic-shell">
      {navOpen && <button className="ic-scrim" aria-label="Cerrar menú" onClick={() => setNavOpen(false)} />}
      <aside ref={side} className={'ic-side' + (navOpen ? ' open' : '')} aria-label="Menú principal">
        <div className="ic-side-brand">
          <LogoMark size={36} className="ic-flex-none" />
          <div className="ic-side-brand-text">
            <div className="ic-side-name">InfraControl 360</div>
            <div className="ic-side-company">{me.empresa.nombre}</div>
          </div>
        </div>
        <nav className="ic-scroll ic-side-nav">
          {NAV.map(([sec, items]) => [sec, items.filter(([k]) => k === 'dashboard' || me.empresa.secciones.includes(k))]).filter(([, items]) => items.length).map(([sec, items]) => (<React.Fragment key={sec}>
            <div className="ic-side-section">{sec}</div>
            {items.map(([k, label, I]) => navItem(k, label, I))}
          </React.Fragment>))}
          {me.perms.usuarios && (<>
            <div className="ic-side-section is-admin">Administración</div>
            {navItem('equipo', 'Equipo y accesos', Users)}
            {navItem('suscripcion', 'Suscripción', CreditCard)}
          </>)}
        </nav>
        <div className="ic-side-user">
          <div className="ic-avatar">{me.user.nombre.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}</div>
          <div className="ic-side-user-text">
            <div className="ic-side-user-name">{me.user.nombre}</div>
            <div className="ic-sm">{ROLES[me.user.rol]}</div>
          </div>
        </div>
      </aside>

      <div className="ic-body">
        {me.viaSuper && (
          <div role="status" className="ic-super">
            <span>Modo superadmin · trabajando dentro de <b>{me.empresa.nombre}</b> ({me.empresa.plan})</span>
            <button className="btn btn-secondary ic-super-btn" onClick={exitEmpresa}>Volver al panel</button>
          </div>
        )}
        <BannerPrueba prueba={me.empresa.prueba} admin={me.perms.usuarios} go={go} />
        <header className="ic-head">
          <button className="btn btn-secondary btn-icon ic-menu-btn" aria-label="Abrir menú" aria-expanded={navOpen} onClick={() => setNavOpen(true)}><Ico i={Menu} size={20} /></button>
          <div className="ic-crumb">
            <span className="ic-num">{me.empresa.nombre}</span>
            {['detalle', 'orden'].includes(route) && crumb && (<><span className="ic-crumb-sep" aria-hidden="true">/</span><span className="ic-crumb-here">{crumb}</span></>)}
          </div>
          <div className="ic-search">
            <div className="ic-search-box">
              <Ico i={Search} className="ic-mute ic-flex-none" />
              <input aria-label="Buscar" placeholder="Buscar ticket, área, equipo, norma…" value={query} onChange={(e) => setQuery(e.target.value)} onFocus={() => { if (!['plan', 'tickets'].includes(route) && (has('plan') || has('tickets'))) go(has('plan') ? 'plan' : 'tickets'); }} />
            </div>
          </div>
          <div className="ic-grow" />
          {canCreate && <button className="btn btn-secondary" aria-label="Nuevo Hallazgo" onClick={() => go('nuevo')}><Ico i={Plus} /><span className="t">Nuevo Hallazgo</span></button>}
          <button className="btn btn-secondary" onClick={logout}>Salir</button>
          <button className="btn btn-secondary btn-icon" onClick={toggleTheme} title="Cambiar tema" aria-label="Cambiar tema"><Ico i={theme === 'dark' ? Sun : Moon} size={20} /></button>
        </header>

        <main className="ic-scroll ic-main">
          {route === 'no-existe' && <NoExiste go={go} />}
          {route !== 'no-existe' && !permitida(route) && <NoIncluida />}
          {route === 'dashboard' && <Dashboard R={R} go={go} />}
          {route !== 'no-existe' && permitida(route) && (<>
            {route === 'plan' && <Plan R={R} view={view} filter={filter} setFilter={setFilter} openTicket={openTicket} go={go} openImport={() => setImportOpen(true)} canCreate={canCreate} canImport={has('importar')} limpiar={limpiarFiltros} />}
            {route === 'kanban' && <Kanban R={R} openTicket={openTicket} setStatus={actions.setStatus} />}
            {route === 'tickets' && <Tickets view={view} total={R.length} openTicket={openTicket} limpiar={limpiarFiltros} />}
            {falta && <NoExiste go={go} titulo="No encontramos ese hallazgo" descripcion={rutaId ? `No hay ningún hallazgo con el folio ${rutaId} en tu empresa.` : 'Todavía no hay hallazgos registrados.'} />}
            {route === 'detalle' && selR && <Detalle key={selR.id} r={selR} go={go} actions={actions} conOrden={has('orden')} />}
            {route === 'orden' && selR && <Orden r={selR} go={go} actions={actions} />}
            {route === 'nuevo' && <Nuevo go={go} onCreate={create} />}
            {route === 'indicadores' && <Remote path="/api/indicadores" dep={R}>{(d) => <Indicadores d={d} />}</Remote>}
            {route === 'contratistas' && <Remote path="/api/contratistas" dep={R}>{(d) => <Contratistas d={d} />}</Remote>}
          </>)}
          {route === 'equipo' && me.perms.usuarios && <Team me={me} flash={flash} />}
          {route === 'suscripcion' && me.perms.usuarios && <Suscripcion flash={flash} />}
          {dlg?.kind === 'reject' && <Dialog title="Rechazar validación" onCancel={() => setDlg(null)} onOk={() => { actions.doReject(dlg.id, dlg.text); setDlg(null); }} okLabel="Rechazar" okDisabled={!dlg.text?.trim()}>
            <div className="field"><label htmlFor="ic-motivo">Motivo de rechazo de la validación <span className="ic-req" aria-hidden="true">*</span></label>
              <textarea id="ic-motivo" className="input" autoFocus required aria-required="true" rows={3} value={dlg.text || ''} onChange={(e) => setDlg({ ...dlg, text: e.target.value })} /></div>
          </Dialog>}
          {importOpen && <ImportModal nextNum={nextNum} onClose={() => setImportOpen(false)} onImport={doImport} flash={flash} />}
        </main>
      </div>
      <Toast aviso={aviso} onClose={cerrarAviso} />
    </div>
  );
}
