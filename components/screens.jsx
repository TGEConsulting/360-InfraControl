'use client';
import React from 'react';
import { ChevronLeft, ChevronRight, FileSpreadsheet, Plus, SearchX } from 'lucide-react';
import { Card, Kicker, Ico, PageHead, BarRow, prioClass, StatusTag, clickable } from './ui';
import { EmptyState } from './estados';

const hv = 'btn btn-secondary';
const pct = (n, t) => (t ? Math.round((n / t) * 100) : 0);
const countBy = (R, f) => { const o = {}; R.forEach((x) => { const k = f(x); o[k] = (o[k] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]); };

// ───────── Dashboard
export function Dashboard({ R, go }) {
  const total = R.length, cerrados = R.filter((x) => x.estatus === 'Cerrado').length, abiertos = total - cerrados;
  const crit = R.filter((x) => x.prio === 'Alta').length;
  const n = (s) => R.filter((x) => x.estatus === s).length;
  const cumpl = pct(cerrados, total);
  const areas = countBy(R, (x) => x.area);
  const kpis = [
    ['Hallazgos registrados', total, 'Plan 2026'], ['Hallazgos abiertos', abiertos, 'No cerrados'],
    ['Hallazgos críticos', crit, 'Prioridad Alta'], ['Cerrados', cerrados, 'Liberados por SGI'],
    ['Cumplimiento', cumpl + '%', `${cerrados} / ${total} cerrados`], ['En proceso', n('En proceso'), 'Ejecución activa'],
    ['Pendiente verificación', n('Pendiente verificación'), 'Por liberar'], ['Áreas con hallazgo', areas.length, 'de 9 áreas de planta'],
  ];
  const est = [['Abierto', 'var(--color-neutral-500)'], ['En proceso', 'var(--color-accent)'], ['Pendiente verificación', 'var(--warn)'], ['Cerrado', 'var(--ok)']];
  const abP = (p) => R.filter((x) => x.estatus !== 'Cerrado' && x.prio === p).length;
  const sla = [['Prioridad Alta', 'Alta', 'var(--err)'], ['Prioridad Media', 'Media', 'var(--warn)'], ['Prioridad Baja', 'Baja', 'var(--ok)']];
  const amax = Math.max(1, ...areas.map((a) => a[1]));
  const elem = countBy(R, (x) => x.categoria).slice(0, 5), emax = Math.max(1, ...elem.map((e) => e[1]));
  const top = areas.slice(0, 5).map((a) => a[0]);
  const hc = (a, p) => R.filter((x) => x.area === a && x.prio === p).length;
  const hmax = Math.max(1, ...top.map((a) => Math.max(hc(a, 'Alta'), hc(a, 'Media'), hc(a, 'Baja'))));
  // Intensidad de cada celda del mapa de calor: el porcentaje es dato, el estilo vive en screens.css.
  const cell = (v) => { const o = v === 0 ? 0.05 : Math.max(0.28, v / hmax); const solid = o > 0.8; const a = solid ? 100 : Math.round(Math.min(o, 0.55) * 100); return { solid, a: a + '%' }; };
  return (
    <section className="ic-screen ic-page ic-w-1500">
      <PageHead title="Dashboard Ejecutivo" sub={`Gestión de infraestructura · Datos en vivo · ${total} hallazgos`}>
        <div className="ic-row-wrap">
          <span className="tag tag-outline">Todas las áreas</span><span className="tag tag-neutral">2026</span>
          <button className={hv + ' ic-btn-sm'} onClick={() => go('plan')}>Ver Plan</button>
        </div>
      </PageHead>
      <div className="ic-grid ic-g4">
        {kpis.map(([l, v, s]) => (
          <Card key={l} className="ic-kpi">
            <Kicker className="ic-mute">{l}</Kicker>
            <div className="ic-kpi-val">{v}</div>
            <div className="ic-sm">{s}</div>
          </Card>
        ))}
      </div>
      <div className="ic-grid ic-g-dash ic-mt14">
        <Card className="ic-p16">
          <Kicker>Cumplimiento general del Plan</Kicker>
          <div className="ic-donut">
            <svg width="128" height="128" viewBox="0 0 128 128" role="img" aria-label={`Cumplimiento ${cumpl}%`}>
              <circle cx="64" cy="64" r="52" fill="none" stroke="color-mix(in srgb,var(--color-text) 12%,transparent)" strokeWidth="14" />
              <circle cx="64" cy="64" r="52" fill="none" stroke="var(--color-accent)" strokeWidth="14" strokeDasharray={`${((cumpl / 100) * 326.7).toFixed(0)} 327`} transform="rotate(-90 64 64)" />
              <text x="64" y="60" textAnchor="middle" fontFamily="var(--font-heading)" fontWeight="600" fontSize="30" fill="var(--color-text)">{cumpl}%</text>
              <text x="64" y="80" textAnchor="middle" fontSize="12" fill="var(--ic-muted)">{cerrados} / {total} cerrados</text>
            </svg>
            <div className="ic-legend">
              <div className="ic-row"><span className="ic-swatch" />Cerrados&nbsp;<strong>{cerrados}</strong></div>
              <div className="ic-row"><span className="ic-swatch is-rest" />Abiertos&nbsp;<strong>{abiertos}</strong></div>
              <div className="ic-legend-foot">Meta mensual: <strong className="ic-ok">≥ 80%</strong></div>
            </div>
          </div>
        </Card>
        <Card className="ic-p16">
          <Kicker>Hallazgos por estatus</Kicker>
          <div className="ic-bars">
            {est.map(([name, color]) => <BarRow key={name} cols="160px 1fr 26px" name={name} dot={color} color={color} pct={pct(n(name), total) + '%'} value={n(name)} />)}
          </div>
          <div className="ic-card-note">Flujo: Abierto → En proceso → Pendiente verificación → Cerrado</div>
        </Card>
        <Card className="ic-p16">
          <Kicker>Prioridad · Hallazgos abiertos</Kicker>
          <div className="ic-bars ic-bars-sla">
            {sla.map(([l, p, c]) => (
              <div key={p}>
                <div className="ic-sla-head"><span><span className="ic-dot" style={{ '--c': c }} />{l}</span><strong>{abP(p)}</strong></div>
                <div className="ic-bar"><i style={{ '--w': pct(abP(p), abiertos) + '%', '--c': c }} /></div>
              </div>
            ))}
            <div className="ic-card-note is-tight">{abiertos} hallazgos abiertos · clasificación ALTA / MEDIA / BAJA</div>
          </div>
        </Card>
      </div>
      <div className="ic-grid ic-g2 ic-mt14">
        <Card className="ic-p16">
          <Kicker>Hallazgos por área</Kicker>
          <div className="ic-bars ic-bars-9">
            {areas.slice(0, 6).map(([a, c]) => <BarRow key={a} cols="190px 1fr 30px" name={a} pct={Math.round((c / amax) * 100) + '%'} value={c} />)}
          </div>
        </Card>
        <Card className="ic-p16">
          <Kicker>Elementos de infraestructura afectados</Kicker>
          <div className="ic-cols">
            {elem.map(([name, c]) => (
              <div key={name} className="ic-col">
                <span className="ic-col-val">{c}</span>
                <div className="ic-col-bar" style={{ '--h': Math.round((c / emax) * 90 + 8) + '%' }} />
                <span className="ic-col-name">{name}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Card className="ic-p16 ic-mt14">
        <div className="ic-between">
          <Kicker>Heatmap de riesgo por área × prioridad</Kicker>
          <div className="ic-heat-legend">Menor<span className="is-low" /><span className="is-mid" /><span className="is-high" />Mayor</div>
        </div>
        <div className="ic-keep ic-heat">
          <div />{['Alta', 'Media', 'Baja', 'Total'].map((h) => <div key={h} className="ic-heat-th">{h}</div>)}
          {top.map((a) => {
            const v = ['Alta', 'Media', 'Baja'].map((p) => hc(a, p));
            return (<React.Fragment key={a}>
              <div className="ic-heat-area">{a}</div>
              {v.map((x, i) => { const k = cell(x); return <div key={i} className={'ic-heat-cell' + (k.solid ? ' is-solid' : '')} style={{ '--a': k.a }}>{x}</div>; })}
              <div className="ic-heat-total">{v[0] + v[1] + v[2]}</div>
            </React.Fragment>);
          })}
        </div>
      </Card>
    </section>
  );
}

// ───────── Plan
const POR_PAGINA = 25;
// Vacío del Plan: sin hallazgos todavía, o ninguno con el filtro y la búsqueda actuales.
function SinHallazgos({ total, canCreate, go, limpiar }) {
  if (total) return <EmptyState icono={<SearchX size={40} strokeWidth={1.5} />} titulo="Ningún hallazgo coincide" descripcion="Prueba con otro filtro u otra búsqueda." accion={limpiar && <button className="btn btn-secondary" onClick={limpiar}>Quitar filtro y búsqueda</button>} />;
  return <EmptyState titulo="Aún no hay hallazgos" descripcion="El Plan de Infraestructura reúne cada hallazgo con su ticket y su orden de trabajo." accion={canCreate && <button className="btn btn-primary" onClick={() => go('nuevo')}><Ico i={Plus} />Registrar el primer hallazgo</button>} />;
}

export function Plan({ R, view, filter, setFilter, openTicket, go, openImport, canCreate = true, canImport = true, limpiar }) {
  const opts = [['todos', 'Todos'], ['abiertos', 'Abiertos'], ['proceso', 'En proceso'], ['cerrados', 'Cerrados']];
  const [pag, setPag] = React.useState(0);
  const paginas = Math.max(1, Math.ceil(view.length / POR_PAGINA));
  React.useEffect(() => { setPag(0); }, [filter, view.length]);
  const p = Math.min(pag, paginas - 1);
  const filas = view.slice(p * POR_PAGINA, (p + 1) * POR_PAGINA);
  return (
    <section className="ic-screen ic-page">
      <PageHead title="Plan de Infraestructura" sub="Fuente única de verdad — cada hallazgo genera Ticket y Orden de Trabajo automáticamente">
        <div className="ic-row">
          {canImport && canCreate && <button className={hv} onClick={openImport}><Ico i={FileSpreadsheet} />Importar Excel</button>}
          {canCreate && <button className="btn btn-primary" onClick={() => go('nuevo')}><Ico i={Plus} />Registrar Hallazgo</button>}
        </div>
      </PageHead>
      <div className="ic-filters">
        <div className="seg">
          {opts.map(([k, l]) => (<label key={k} className="seg-opt"><input type="radio" name="pf" checked={filter === k} onChange={() => setFilter(k)} /><span>{l}</span></label>))}
        </div>
        <span>{view.length} de {R.length} hallazgos</span>
      </div>
      {!view.length ? <SinHallazgos total={R.length} canCreate={canCreate} go={go} limpiar={limpiar} /> : (
      <div className="blueprint ic-flush">
        <div className="ic-xscroll">
          <table className="table ic-tbl-plan">
            <thead><tr>{['No. Ticket', 'Fecha', 'Área / Edificio', 'Elemento', 'Hallazgo', 'Prioridad', 'Ejecutor', 'Estatus', 'Fecha prog.', ''].map((h, i) => <th key={i} scope="col" className={i === 4 ? 'ic-th-wide' : 'ic-nowrap'}>{h || <span className="ic-sr">Abrir</span>}</th>)}</tr></thead>
            <tbody>
              {filas.map((t) => (
                <tr key={t.id} {...clickable(() => openTicket(t.id))} aria-label={'Abrir ' + t.id} className="ic-row-link">
                  <td className="ic-id">{t.id}</td>
                  <td className="ic-nowrap ic-mute">{t.fecha}</td>
                  <td className="ic-nowrap"><div>{t.area}</div><div className="ic-sm">{t.edificio}</div></td>
                  <td className="ic-nowrap">{t.categoria}</td>
                  <td className="ic-td-desc"><div className="ic-clamp2">{t.desc}</div></td>
                  <td><span className={prioClass(t.prio)}>{t.prio}</span></td>
                  <td className="ic-td-sm">{t.ejecutor}</td>
                  <td><StatusTag s={t.estatus} /></td>
                  <td className="ic-nowrap ic-mute">{t.fechaProg}</td>
                  <td className="ic-td-end"><Ico i={ChevronRight} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {paginas > 1 && (
          <nav className="ic-pager" aria-label="Páginas del plan">
            <span aria-live="polite">{p * POR_PAGINA + 1}–{Math.min((p + 1) * POR_PAGINA, view.length)} de {view.length}</span>
            <div>
              <button className="btn btn-secondary" disabled={p === 0} onClick={() => setPag(p - 1)}><Ico i={ChevronLeft} />Anterior</button>
              <button className="btn btn-secondary" disabled={p >= paginas - 1} onClick={() => setPag(p + 1)}>Siguiente<Ico i={ChevronRight} /></button>
            </div>
          </nav>
        )}
      </div>
      )}
    </section>
  );
}

// ───────── Kanban
const COLS = [['Abierto', 'var(--color-neutral-500)'], ['En proceso', 'var(--color-accent)'], ['Pendiente verificación', 'var(--warn)'], ['Cerrado', 'var(--ok)']];

// Tarjeta del Kanban: arrastre con ratón (HTML5 DnD) y con dedo (pulsación larga + mover).
function KCard({ c, drag, board, setStatus, openTicket }) {
  const ref = React.useRef(null);
  const [ghost, setGhost] = React.useState(null);
  const st = React.useRef({ timer: null, on: false, x0: 0, y0: 0, col: null, moved: false });
  const colAt = (x, y) => { const el = document.elementFromPoint(x, y); return el ? el.closest('.ic-kcol') : null; };
  const mark = (col) => { document.querySelectorAll('.ic-kcol.ic-over').forEach((n) => { if (n !== col) n.classList.remove('ic-over'); }); if (col) col.classList.add('ic-over'); };
  React.useEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const s = st.current;
    const start = (e) => {
      const t = e.touches[0]; s.x0 = t.clientX; s.y0 = t.clientY; s.on = false; s.moved = false;
      clearTimeout(s.timer);
      s.timer = setTimeout(() => { s.on = true; if (navigator.vibrate) navigator.vibrate(15); setGhost({ x: s.x0, y: s.y0 }); }, 320);
    };
    const move = (e) => {
      const t = e.touches[0];
      if (!s.on) { if (Math.hypot(t.clientX - s.x0, t.clientY - s.y0) > 10) clearTimeout(s.timer); return; }
      e.preventDefault(); s.moved = true;
      setGhost({ x: t.clientX, y: t.clientY });
      const b = board.current;
      if (b) { const r = b.getBoundingClientRect(); if (t.clientX > r.right - 48) b.scrollLeft += 14; else if (t.clientX < r.left + 48) b.scrollLeft -= 14; }
      s.col = colAt(t.clientX, t.clientY); mark(s.col);
    };
    const end = (e) => {
      clearTimeout(s.timer);
      if (!s.on) return;
      e.preventDefault(); // evita el click sintético que abriría el detalle
      const t = e.changedTouches[0]; const col = colAt(t.clientX, t.clientY) || s.col;
      s.on = false; setGhost(null); mark(null);
      const to = col && col.getAttribute('data-col');
      if (to && to !== c.estatus) setStatus(c.id, to, `Movido a "${to}"`);
    };
    const cancel = () => { clearTimeout(s.timer); s.on = false; setGhost(null); mark(null); };
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', end, { passive: false });
    el.addEventListener('touchcancel', cancel);
    return () => { clearTimeout(s.timer); el.removeEventListener('touchstart', start); el.removeEventListener('touchmove', move); el.removeEventListener('touchend', end); el.removeEventListener('touchcancel', cancel); };
  }, [c.id, c.estatus, setStatus, board]);
  return (
    <>
      <div ref={ref} className={'ic-kwrap' + (ghost ? ' is-dragging' : '')} onContextMenu={(e) => e.preventDefault()}>
        <Card className="ic-lift ic-kcard" draggable onDragStart={() => { drag.current = c.id; }} {...clickable(() => openTicket(c.id))} aria-label={'Abrir ' + c.id}>
          <div className="ic-between"><span className="ic-kcard-id">{c.id}</span><span className={prioClass(c.prio)}>{c.prio}</span></div>
          <div className="ic-kcard-desc ic-clamp3">{c.desc}</div>
          <div className="ic-kcard-foot"><span>{c.area}</span><span>{c.ejecutor}</span></div>
        </Card>
      </div>
      {ghost && <div className="ic-ghost" style={{ left: ghost.x, top: ghost.y }}>{c.id}</div>}
    </>
  );
}
export function Kanban({ R, openTicket, setStatus }) {
  const drag = React.useRef(null);
  const board = React.useRef(null);
  return (
    <section className="ic-screen ic-page">
      <PageHead title="Tablero Kanban de Hallazgos" sub="Arrastra una tarjeta (con el dedo: mantenla pulsada) a otra columna para cambiar su estatus — el cambio se guarda y actualiza el Dashboard e Indicadores" />
      <div ref={board} className="ic-scroll ic-board">
        {COLS.map(([title, color]) => {
          const cards = R.filter((t) => t.estatus === title);
          return (
            <div key={title} data-col={title} className="ic-kcol"
              onDragOver={(e) => e.preventDefault()}
              onDragEnter={(e) => { e.preventDefault(); e.currentTarget.classList.add('ic-over'); }}
              onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.classList.remove('ic-over'); }}
              onDrop={(e) => { e.preventDefault(); e.currentTarget.classList.remove('ic-over'); if (drag.current) { setStatus(drag.current, title, `Movido a "${title}"`); drag.current = null; } }}>
              <div className="ic-kcol-head">
                <div className="ic-row"><span className="ic-dot" style={{ '--c': color }} /><span className="ic-kcol-title">{title}</span></div>
                <span className="tag tag-neutral">{cards.length}</span>
              </div>
              <div className="ic-kcol-list">
                {cards.map((c) => (
                  <KCard key={c.id} c={c} drag={drag} board={board} setStatus={setStatus} openTicket={openTicket} />
                ))}
                {!cards.length && <div className="ic-kcol-empty">Sin hallazgos en este estatus</div>}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

// ───────── Tickets
export function Tickets({ view, total, openTicket, limpiar }) {
  return (
    <section className="ic-screen ic-page">
      <PageHead title="Tickets" sub="Generados automáticamente desde el Plan de Infraestructura" />
      {!view.length && <SinHallazgos total={total} canCreate={false} limpiar={limpiar} />}
      <div className="ic-grid ic-g-cards">
        {view.map((t) => (
          <Card key={t.id} className="ic-lift ic-ticket" {...clickable(() => openTicket(t.id))} aria-label={'Abrir ' + t.id}>
            <div className="ic-between"><span className="ic-id">{t.id}</span><StatusTag s={t.estatus} /></div>
            <div className="ic-ticket-desc ic-clamp2">{t.desc}</div>
            <div className="ic-row-wrap"><span className={prioClass(t.prio)}>{t.prio}</span><span className="tag tag-neutral">{t.categoria}</span><span className="tag tag-neutral">{t.ejecutor}</span></div>
            <div className="ic-foot"><span>{t.area} · {t.edificio}</span><span>{t.fecha}</span></div>
          </Card>
        ))}
      </div>
    </section>
  );
}

// ───────── Indicadores
// Los datos llegan ya calculados del servidor (/api/indicadores), que solo responde si la sección está contratada.
export function Indicadores({ d }) {
  const { total, cerrados: cerr, alta: crit, enProceso: enp, pendiente: pen, edificios: edi } = d;
  const elem = d.elementoTop ? [d.elementoTop] : [], areas = d.areaTop ? [d.areaTop] : [];
  const P = (v) => pct(v, total) + '%';
  const ind = [
    ['Cumplimiento del Plan', P(cerr), P(cerr), 'var(--color-accent)', `${cerr} / ${total} cerrados`],
    ['Hallazgos Prioridad Alta', P(crit), P(crit), 'var(--err)', `${crit} de ${total}`],
    ['En proceso', P(enp), P(enp), 'var(--color-accent)', `${enp} de ${total}`],
    ['Pendiente verificación', P(pen), P(pen), 'var(--warn)', `${pen} de ${total}`],
    ['Elemento más frecuente', elem[0] ? elem[0][0] : '—', elem[0] ? P(elem[0][1]) : '0%', 'var(--color-accent)', elem[0] ? `${elem[0][1]} de ${total}` : '—'],
    ['Área con más hallazgos', areas[0] ? areas[0][0].split(' ')[0] : '—', areas[0] ? P(areas[0][1]) : '0%', 'var(--color-accent)', areas[0] ? `${areas[0][1]} de ${total}` : '—'],
    ['Origen Recorrido / AUI', '100%', '100%', 'var(--ok)', `${total} de ${total} hallazgos`],
    ['MTTR / Costos', 'N/D', '4%', 'var(--color-neutral-500)', 'No capturado'],
  ];
  const emax = Math.max(1, ...edi.map((e) => e[1]));
  return (
    <section className="ic-screen ic-page ic-w-1400">
      <PageHead title="Indicadores" sub={`Calculados en vivo sobre ${total} hallazgos · se recalculan con cada cambio de estatus o alta`} />
      <div className="ic-grid ic-g4">
        {ind.map(([l, v, p, c, s]) => (
          <Card key={l} className="ic-ind">
            <Kicker className="ic-mute">{l}</Kicker>
            <span className="ic-ind-val">{v}</span>
            <div className="ic-bar ic-bar-5"><i style={{ '--w': p, '--c': c }} /></div>
            <span className="ic-sm">{s}</span>
          </Card>
        ))}
      </div>
      <div className="ic-grid ic-g2 ic-mt14">
        <Card className="ic-p16">
          <Kicker>Cumplimiento por área (% cerrados)</Kicker>
          <div className="ic-bars ic-bars-10">
            {d.areas.map(([a, c, cerrados]) => {
              const p = pct(cerrados, c);
              return <BarRow key={a} cols="200px 1fr 42px" name={a} pct={p + '%'} value={p + '%'} h={15} color={p >= 80 ? 'var(--ok)' : p >= 40 ? 'var(--warn)' : 'var(--err)'} />;
            })}
          </div>
        </Card>
        <Card className="ic-p16">
          <Kicker>Hallazgos por edificio</Kicker>
          <div className="ic-cols is-tall">
            {edi.map(([name, c]) => (
              <div key={name} className="ic-col">
                <span className="ic-col-val">{c}</span>
                <div className="ic-col-bar" style={{ '--h': Math.round((c / emax) * 90 + 8) + '%' }} />
                <span className="ic-col-name">{name}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </section>
  );
}

// ───────── Contratistas
// Los datos llegan ya calculados del servidor (/api/contratistas), que solo responde si la sección está contratada.
export function Contratistas({ d }) {
  const prov = d.ejecutores;
  const pie = { length: d.pie.asignados }, pc = d.pie.cerrados, pp = d.pie.enProceso;
  const mx = Math.max(1, ...prov.map((p) => p[1]));
  return (
    <section className="ic-screen ic-page ic-w-1400">
      <PageHead title="Contratistas · Dashboard PIE" sub="Ejecutores del Plan · conteos en vivo" />
      <div className="ic-grid ic-g-contr">
        <Card className="ic-gap14">
          <div className="ic-between-top">
            <div><h4 className="ic-m0">Proveedor Imp-Rex (PIE)</h4><div className="ic-sm">Obra civil · pisos epóxicos · sellado sanitario</div></div>
            <span className="tag tag-accent">PIE</span>
          </div>
          <div className="ic-grid ic-g4 ic-gap12">
            <div><Kicker>Asignados</Kicker><div className="ic-big">{pie.length}</div></div>
            <div><Kicker>Cerrados</Kicker><div className="ic-big ic-ok">{pc}</div></div>
            <div><Kicker>En proceso</Kicker><div className="ic-big ic-accent">{pp}</div></div>
            <div><Kicker>Cumplimiento</Kicker><div className="ic-big">{pie.length ? pct(pc, pie.length) + '%' : '—'}</div></div>
          </div>
          <div className="ic-sep">
            <Kicker className="ic-kicker-gap">Hallazgos por ejecutor / recurso</Kicker>
            <div className="ic-stack ic-gap9">
              {prov.map(([n, c]) => <BarRow key={n} cols="170px 1fr 26px" name={n} pct={Math.round((c / mx) * 100) + '%'} value={c} h={15} />)}
            </div>
          </div>
        </Card>
        <Card className="ic-gap10">
          <Kicker>Ejecutores del Plan</Kicker>
          {prov.map(([n, c, cerr], i) => (
            <div key={n} className="ic-prov-row">
              <span className="ic-prov-rank">{i + 1}</span>
              <div className="ic-grow"><div className="ic-prov-name ic-ellipsis">{n}</div><div className="ic-sm">{c} hallazgos · {cerr} cerrados</div></div>
              <span className="ic-prov-count">{c}</span>
            </div>
          ))}
        </Card>
      </div>
    </section>
  );
}
