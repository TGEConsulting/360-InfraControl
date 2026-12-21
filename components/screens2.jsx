'use client';
import React from 'react';
import { Check, ChevronLeft, CircleX, RotateCcw, Send, TriangleExclamationPoint, Wrench } from 'lucide-react';
import { Card, Kicker, Ico, Timeline, prioClass, StatusTag } from './ui';

export const otOf = (r) => 'OT-2026-' + String(r.folio).slice(-6);
// Sin la sección Órdenes de Trabajo el servidor no entrega el checklist.
export const avanceOf = (r) => (r.checklist?.length ? Math.round((r.checklist.filter((c) => c.done).length / r.checklist.length) * 100) : 0);

export function buildTimeline(r) {
  const ac = 'var(--color-accent)', wn = 'var(--warn)', ok = 'var(--ok)', er = 'var(--err)', ne = 'var(--color-neutral-500)';
  const tl = [
    { action: 'Hallazgo registrado', note: `Generado desde recorrido de inocuidad · Ticket ${r.id} creado + correo enviado.`, time: r.fecha, user: r.reportadoPor, color: ac },
    { action: 'Ticket recibido por Mantenimiento', note: `Verificación de información · prioridad ${r.prio}.`, time: r.fecha, user: 'Jefe de Mantenimiento', color: ac },
    { action: 'Orden de Trabajo generada', note: `${otOf(r)} → ${r.proveedor}.`, time: r.fecha, user: 'Sistema', color: ac },
  ];
  if (['En proceso', 'Pendiente verificación', 'Cerrado'].includes(r.estatus)) tl.push({ action: 'En ejecución', note: `Intervención técnica con inocuidad — avance ${avanceOf(r)}%.`, time: 'Programado ' + r.fechaProg, user: r.proveedor, color: wn });
  if (r.validacion.estado === 'Rechazada') tl.push({ action: 'Validación rechazada', note: `${r.validacion.motivo} — OT regresada a En ejecución.`, time: '—', user: 'Coordinador de Inocuidad', color: er });
  if (['Pendiente verificación', 'Cerrado'].includes(r.estatus)) tl.push({ action: 'Enviada a validación', note: 'Cierre de OT — pendiente liberación de Inocuidad.', time: '—', user: 'Jefe de Mantenimiento', color: ac });
  if (r.estatus === 'Cerrado') tl.push({ action: 'Cerrado con liberación de Inocuidad', note: 'Evidencia de cierre registrada en Plan de Infraestructura.', time: '—', user: 'Coordinador de Inocuidad', color: ok });
  else tl.push({ action: 'Próximo paso', note: r.estatus === 'Abierto' ? 'Iniciar ejecución de la acción correctiva.' : r.estatus === 'En proceso' ? 'Completar checklist y enviar a validación.' : 'Aprobar o rechazar la validación.', time: '—', user: '—', color: ne });
  r.comments.forEach((c) => tl.push({ action: 'Comentario', note: c.text, time: c.time, user: c.user, color: ac }));
  return tl;
}

const Back = ({ onClick, children }) => (
  <button className="btn btn-ghost ic-back" onClick={onClick}><Ico i={ChevronLeft} />{children}</button>
);
const Field = ({ label, children, muted }) => (<div><Kicker>{label}</Kicker><div className={'ic-field-val' + (muted ? ' ic-mute' : '')}>{children}</div></div>);

// ───────── Detalle de ticket
export function Detalle({ r, go, actions, conOrden = true }) {
  const [comment, setComment] = React.useState('');
  const send = () => { if (comment.trim()) { actions.addComment(r.id, comment.trim()); setComment(''); } };
  const st = r.estatus;
  return (
    <section className="ic-screen ic-page-detail ic-w-1300">
      <Back onClick={() => go('plan')}>Volver al Plan</Back>
      <div className="ic-grid ic-g-detail">
        <div className="ic-stack ic-gap16">
          <Card className="ic-gap12">
            <div className="ic-between-top">
              <div>
                <div className="ic-row-wrap ic-row-10"><h3 className="ic-m0">{r.id}</h3><span className={prioClass(r.prio)}>Prioridad&nbsp;{r.prio}</span><StatusTag s={st} /></div>
                <div className="ic-meta">Hallazgo {r.folio} · Registrado {r.fecha} por {r.reportadoPor}</div>
              </div>
              {conOrden && <button className="btn btn-secondary" onClick={() => go('orden')}><Ico i={Wrench} />Ver Orden de Trabajo</button>}
            </div>
            {r.validacion.estado === 'Rechazada' && (
              <div role="alert" className="ic-alert-err">
                <Ico i={TriangleExclamationPoint} />
                <span><strong>Validación rechazada.</strong> {r.validacion.motivo} — OT regresada a "En ejecución".</span>
              </div>
            )}
            <div className="ic-sep"><Kicker>Hallazgo (descripción completa)</Kicker><p className="ic-para">{r.desc}</p></div>
            <div className="ic-grid ic-g4 ic-gap12 ic-sep">
              <Field label="Área">{r.area}</Field><Field label="Edificio">{r.edificio}</Field><Field label="Elemento">{r.categoria}</Field><Field label="Tipo">{r.tipo}</Field>
              <Field label="Origen">{r.origen}</Field><Field label="Norma aplicable">{r.norma}</Field><Field label="Fecha programada">{r.fechaProg}</Field>
              <Field label="Costo estimado" muted>{r.costoEst}</Field>
            </div>
            <div className="ic-sep"><Kicker>Observaciones</Kicker><p className="ic-para is-sm">{r.obs}</p></div>
          </Card>
          <Card className="ic-gap12">
            <Kicker>Acciones del ticket</Kicker>
            <div className="ic-row-wrap">
              {st === 'Abierto' && <button className="btn btn-primary" onClick={() => actions.setStatus(r.id, 'En proceso', 'Ejecución iniciada')}>Iniciar ejecución</button>}
              {st === 'En proceso' && <button className="btn btn-primary" onClick={() => actions.setStatus(r.id, 'Pendiente verificación', 'Enviado a validación de Inocuidad')}>Enviar a validación</button>}
              {st === 'Pendiente verificación' && (<>
                <button className="btn btn-primary" onClick={() => actions.setStatus(r.id, 'Cerrado', 'Ticket cerrado con liberación de Inocuidad')}><Ico i={Check} />Aprobar y cerrar</button>
                <button className="btn btn-secondary ic-btn-danger" onClick={() => actions.reject(r.id)}><Ico i={CircleX} />Rechazar</button>
              </>)}
              {st === 'Cerrado' && <button className="btn btn-secondary" onClick={() => actions.setStatus(r.id, 'Abierto', 'Ticket reabierto')}><Ico i={RotateCcw} />Reabrir</button>}
            </div>
            <div className="ic-sep is-11">
              <Kicker className="ic-kicker-7">Reclasificar prioridad</Kicker>
              <div className="seg">{['Alta', 'Media', 'Baja'].map((p) => (<label key={p} className="seg-opt"><input type="radio" name="selprio" checked={r.prio === p} onChange={() => actions.setPrio(r.id, p)} /><span>{p}</span></label>))}</div>
            </div>
          </Card>
        </div>
        <Card className="ic-gap14">
          <Kicker>Línea de tiempo · Trazabilidad</Kicker>
          <Timeline items={buildTimeline(r)} />
          <div className="ic-comment">
            <input className="input ic-comment-input" aria-label="Comentario" value={comment} onChange={(e) => setComment(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Escribe un comentario…" />
            <button className="btn btn-secondary ic-btn-send" onClick={send}><Ico i={Send} />Enviar</button>
          </div>
        </Card>
      </div>
    </section>
  );
}

// ───────── Orden de trabajo
export function Orden({ r, go, actions }) {
  const av = avanceOf(r) + '%';
  return (
    <section className="ic-screen ic-page-detail ic-w-1300">
      <Back onClick={() => go('detalle')}>Volver al Ticket</Back>
      <div className="ic-ot-head">
        <div>
          <div className="ic-row-wrap ic-row-10"><h2 className="ic-m0">{otOf(r)}</h2><StatusTag s={r.estatus} /></div>
          <p className="ic-ot-sub">Derivada de {r.id} · {r.area} — {r.categoria}</p>
        </div>
        {r.estatus === 'En proceso' && <button className="btn btn-primary" onClick={() => actions.setStatus(r.id, 'Pendiente verificación', 'Enviado a validación de Inocuidad')}><Ico i={Send} />Enviar a validación</button>}
      </div>
      <p className="ic-ot-hint">Marca los ítems del checklist para actualizar el avance en tiempo real. Horas-hombre y costo no se capturan en PR-MAN-21.</p>
      <div className="ic-grid ic-g4 ic-ot-kpis">
        <Card className="ic-otk"><Kicker>Avance del checklist</Kicker><span className="ic-big">{av}</span><div className="ic-bar is-ot"><i style={{ '--w': av }} /></div></Card>
        <Card className="ic-otk"><Kicker>Horas hombre</Kicker><span className="ic-big ic-mute">N/D</span><span className="ic-sm">No capturado</span></Card>
        <Card className="ic-otk"><Kicker>Costo real / est.</Kicker><span className="ic-mid ic-mute">No especificado</span><span className="ic-sm">Sin dato en fuente</span></Card>
        <Card className="ic-otk"><Kicker>Contratista / recurso</Kicker><span className="ic-mid is-gap">{r.proveedor}</span><span className="ic-sm">Ejecutor: {r.ejecutor}</span></Card>
      </div>
      <div className="ic-grid ic-g-orden">
        <Card className="ic-gap6">
          <Kicker>Checklist de ejecución</Kicker>
          <div className="ic-stack ic-mt6">
            {r.checklist.map((c, i) => (
              <label key={c.label} className={'ic-check' + (c.done ? ' is-done' : '')}>
                <input type="checkbox" checked={c.done} onChange={() => actions.toggleCheck(r.id, i)} />
                <span className="ic-check-box" aria-hidden="true">{c.done ? '✓' : ''}</span>
                <span className="ic-check-label">{c.label}</span>
              </label>
            ))}
          </div>
        </Card>
        <Card className="ic-gap10"><Kicker>Línea de tiempo · Seguimiento (tipo Jira)</Kicker><Timeline items={buildTimeline(r)} /></Card>
      </div>
    </section>
  );
}

// ───────── Nuevo hallazgo
const OPT = {
  origen: ['Recorrido / AUI', 'Recorrido', 'Hallazgo', 'Correo', 'Otra'],
  reportadoPor: ['Coordinador de Inocuidad', 'Coordinador de Seguridad e Higiene', 'Jefe de SHE', 'Supervisor de SHE'],
  area: ['Recepción de Leche', 'Área de Queso Oaxaca', 'Almacén de Materias Primas', 'Accesos y Pasillos', 'Pasteurización', 'Envasado Aséptico', 'Área de Crema', 'Laboratorio'],
  edificio: ['Nave 1', 'Nave 2', 'Nave 3', 'Almacén Principal', 'Oficinas Centrales', 'Patio / Exterior'],
  tipo: ['Infraestructura', 'Equipo', 'Servicio', 'Higiene'],
  categoria: ['Piso', 'Techo', 'Pared', 'Ventana', 'Luminaria', 'Curva Sanitaria', 'Drenaje/Coladera', 'Tubería de Vapor'],
  norma: ['ISO 22002-100:2025', 'ISO 22102-1:2025', 'FSSC 22000 v7', 'NOM-251-SSA1-2009'],
  ejecutor: ['Mtto. interno', 'Proveedor Imp-Rex', 'Póliza', 'Servicio'],
};
export function Nuevo({ go, onCreate }) {
  const [f, setF] = React.useState({ fecha: '20 Jul 2026', origen: OPT.origen[0], reportadoPor: OPT.reportadoPor[0], area: OPT.area[0], edificio: OPT.edificio[0], tipo: OPT.tipo[0], categoria: OPT.categoria[0], norma: OPT.norma[0], ejecutor: OPT.ejecutor[0], desc: '', prio: 'Alta', fechaProg: '—', proveedor: 'Mtto. interno', accion: '' });
  const [busy, setBusy] = React.useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const Sel = ({ k, label }) => (<div className="field"><label htmlFor={'f_' + k}>{label}</label><select id={'f_' + k} className="input" value={f[k]} onChange={set(k)}>{OPT[k].map((o) => <option key={o}>{o}</option>)}</select></div>);
  const Txt = ({ k, label }) => (<div className="field"><label htmlFor={'f_' + k}>{label}</label><input id={'f_' + k} className="input" value={f[k]} onChange={set(k)} /></div>);
  const [errDesc, setErrDesc] = React.useState('');
  const descRef = React.useRef(null);
  const submit = async () => {
    // Campo obligatorio: el error va debajo del campo y el foco regresa a él.
    if (!f.desc.trim()) { setErrDesc('Escribe qué encontraste, dónde está y qué riesgo tiene.'); descRef.current?.focus(); return; }
    setErrDesc(''); setBusy(true); await onCreate({ ...f, proveedor: f.proveedor || f.ejecutor, obs: 'Alta manual desde InfraControl 360.' }); setBusy(false);
  };
  return (
    <section className="ic-screen ic-page ic-w-960">
      <Back onClick={() => go('plan')}>Cancelar</Back>
      <h2 className="ic-m0">Registrar Hallazgo</h2>
      <p className="ic-lead">Al guardar se asigna folio consecutivo y se crean automáticamente el <strong>Ticket</strong> y la <strong>Orden de Trabajo</strong>.</p>
      <Card className="ic-gap18">
        <div className="ic-grid ic-g3">
          <Txt k="fecha" label="Fecha reporte" /><Sel k="origen" label="Origen" /><Sel k="reportadoPor" label="Reportado por" />
          <Sel k="area" label="Área" /><Sel k="edificio" label="Edificio" /><Sel k="tipo" label="Categoría" />
          <Sel k="categoria" label="Elemento / Tipo" /><Sel k="norma" label="Norma aplicable" /><Sel k="ejecutor" label="Ejecutor / recurso" />
        </div>
        <div className="field"><label htmlFor="f_desc">Hallazgo (descripción completa) <span className="ic-req" aria-hidden="true">*</span></label><textarea id="f_desc" ref={descRef} className="input" required aria-required="true" aria-invalid={!!errDesc} aria-describedby={errDesc ? 'f_desc_err' : undefined} value={f.desc} onChange={(e) => { set('desc')(e); if (errDesc && e.target.value.trim()) setErrDesc(''); }} placeholder="Describe el hallazgo, ubicación exacta y el riesgo de inocuidad asociado…" />
          {errDesc && <p id="f_desc_err" className="ic-field-error"><Ico i={TriangleExclamationPoint} />{errDesc}</p>}</div>
        <div className="ic-grid ic-g3">
          <div className="field"><label>Prioridad</label>
            <div className="ic-prio-opts">{['Alta', 'Media', 'Baja'].map((p) => (
              <label key={p} className="radio ic-prio-opt"><input type="radio" name="f_prio" checked={f.prio === p} onChange={() => setF((s) => ({ ...s, prio: p }))} /><span className="dot" />{p}</label>
            ))}</div>
          </div>
          <Txt k="fechaProg" label="Fecha programada" /><Txt k="proveedor" label="Proveedor / recurso" />
        </div>
        <div className="field"><label htmlFor="f_accion">Acción correctiva recomendada</label><textarea id="f_accion" className="input ic-ta-sm" value={f.accion} onChange={set('accion')} placeholder="Enumerar actividades / materiales / alcance necesarios para liberar y cerrar el hallazgo…" /></div>
        <div className="ic-form-foot">
          <button className="btn btn-secondary" onClick={() => go('plan')}>Cancelar</button>
          <button className="btn btn-primary" disabled={busy} onClick={submit}><Ico i={Check} />Guardar y generar Ticket</button>
        </div>
      </Card>
    </section>
  );
}
