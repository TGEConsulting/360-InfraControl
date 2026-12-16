'use client';
import React from 'react';
import { Kicker, Icon, Corners, prioClass, useFocusTrap } from './ui';

const IMPORT_MAP = [
  ['Fecha Reporte', 'Fecha'], ['Origen', 'Origen'], ['Reportado por', 'Reportado por'], ['Área', 'Área'], ['Edificio', 'Edificio'], ['Categoría', 'Categoría / Tipo'],
  ['Tipo', 'Elemento'], ['Hallazgo (Descripción Completa)', 'Hallazgo'], ['Evidencia Inicio', 'Evidencia inicio'], ['No Ticket', 'Ignorado — el sistema asigna folio', false],
  ['Ticket Tipo', 'Tipo de ticket'], ['Prioridad', 'Prioridad'], ['OT Asignada', 'Orden de Trabajo'], ['Acción Correctiva Recomendada', 'Acción correctiva'],
  ['Fecha Programada', 'Fecha programada'], ['Fecha Real Cierre', 'Fecha real de cierre'], ['Proveedor / Recurso', 'Proveedor / recurso'], ['Responsable', 'Responsable / ejecutor'],
  ['Costo Estimado ($)', 'Costo estimado'], ['Evidencia Cierre', 'Evidencia cierre'], ['Columna1', 'Ignorado', false], ['Estatus', 'Estatus'], ['Observaciones', 'Observaciones'],
].map(([excel, sistema, ok = true]) => ({ excel, sistema, ok }));

export function mapRow(o) {
  const g = (...keys) => { for (const k in o) { const nk = k.toLowerCase().replace(/\s+/g, ' ').trim(); if (keys.some((x) => nk.includes(x))) return o[k]; } return ''; };
  const norm = (v) => (v == null ? '' : String(v).trim());
  let prio = norm(g('prioridad')).toLowerCase(); prio = prio.startsWith('alt') ? 'Alta' : prio.startsWith('baj') ? 'Baja' : 'Media';
  let est = norm(g('estatus')).toLowerCase(); est = est.includes('cerr') ? 'Cerrado' : est.includes('proceso') ? 'En proceso' : est.includes('verific') || est.includes('pend') ? 'Pendiente verificación' : 'Abierto';
  return {
    fecha: norm(g('fecha reporte', 'fecha')) || '—', origen: norm(g('origen')) || 'Recorrido / AUI', reportadoPor: norm(g('reportado')) || 'Coordinador de Inocuidad',
    area: norm(g('área', 'area')) || 'Área General', edificio: norm(g('edificio')) || 'Nave 1', tipo: norm(g('categoría', 'categoria')) || 'Infraestructura', categoria: norm(g('tipo')) || 'Elemento',
    desc: norm(g('hallazgo', 'descripción', 'descripcion')) || '(Sin descripción)', prio, estatus: est, accion: norm(g('acción', 'accion', 'correctiva')) || '—',
    fechaProg: norm(g('programada')) || '—', proveedor: norm(g('proveedor', 'recurso')) || 'Mtto. interno', ejecutor: norm(g('responsable')) || 'Mtto. interno',
    obs: norm(g('observaciones')) || 'Importado desde Excel.', norma: 'ISO 22002-100:2025', costoEst: norm(g('costo')) || 'No especificado',
  };
}

const base = { norma: 'ISO 22002-100:2025', costoEst: 'No especificado', fechaProg: '—', estatus: 'Abierto', obs: 'Importado desde F02.xlsx.' };
const SAMPLE = [
  { ...base, fecha: '12 Jul 2026', origen: 'Recorrido / AUI', reportadoPor: 'Coordinador de Inocuidad', area: 'Envasado Aséptico', edificio: 'Nave 1', categoria: 'Pared', tipo: 'Infraestructura', prio: 'Alta', ejecutor: 'Póliza', proveedor: 'Póliza', accion: 'Resanar y repintar muro con pintura epóxica sanitaria.', desc: 'Pintura desprendida en muro junto a llenadora 2 — riesgo de partícula extraña sobre producto.' },
  { ...base, fecha: '12 Jul 2026', origen: 'Recorrido / AUI', reportadoPor: 'Coordinador de Seguridad e Higiene', area: 'Área de Crema', edificio: 'Nave 2', categoria: 'Drenaje/Coladera', tipo: 'Infraestructura', prio: 'Media', ejecutor: 'Mtto. interno', proveedor: 'Mtto. interno', accion: 'Colocar rejilla sanitaria y sellar contorno.', desc: 'Coladera sin rejilla en pasillo de crema — riesgo de ingreso de plaga y retorno de olores.' },
  { ...base, fecha: '13 Jul 2026', origen: 'Correo', reportadoPor: 'Jefe de SHE', area: 'Laboratorio', edificio: 'Oficinas Centrales', categoria: 'Luminaria', tipo: 'Servicio', prio: 'Baja', ejecutor: 'Mtto. interno', proveedor: 'Mtto. interno', norma: 'ISO 22102-1:2025', accion: 'Sustituir balastro y lámpara sobre mesa de análisis.', desc: 'Lámpara parpadeante sobre mesa de análisis del laboratorio de calidad.' },
  { ...base, fecha: '13 Jul 2026', origen: 'Recorrido / AUI', reportadoPor: 'Coordinador de Inocuidad', area: 'Pasteurización', edificio: 'Nave 1', categoria: 'Tubería de Vapor', tipo: 'Gas y Vapor', prio: 'Alta', ejecutor: 'Mtto. interno', proveedor: 'Mtto. interno', norma: 'NOM-251-SSA1-2009', accion: 'Reponer aislamiento térmico y sellar fuga.', desc: 'Aislamiento de tubería de vapor desprendido sobre línea de pasteurización con condensación visible.' },
];

export function ImportModal({ nextNum, onClose, onImport, flash }) {
  const [rows, setRows] = React.useState(null);
  const [fileName, setFileName] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const input = React.useRef(null);
  const box = React.useRef(null);
  useFocusTrap(box, onClose);
  const pad = (n) => String(n).padStart(6, '0');

  const onFile = async (e) => {
    const file = e.target.files && e.target.files[0]; if (!file) return;
    try {
      const XLSX = await import('xlsx');
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      let best = [];
      wb.SheetNames.forEach((n) => { const j = XLSX.utils.sheet_to_json(wb.Sheets[n], { defval: '', raw: false }); if (j.length > best.length) best = j; });
      const parsed = best.map(mapRow).filter((r) => r.desc && r.desc !== '(Sin descripción)');
      if (!parsed.length) return flash('No se detectaron filas de hallazgos en el archivo');
      setRows(parsed); setFileName(file.name);
    } catch (err) { flash('No se pudo leer el archivo: ' + err.message); }
    e.target.value = '';
  };
  const doImport = async () => { setBusy(true); await onImport(rows); setBusy(false); };

  return (
    <div className="ic-imp-back">
      <div ref={box} tabIndex={-1} className="elev-lg ic-imp" role="dialog" aria-modal="true" aria-labelledby="ic-imp-title">
        <div className="ic-imp-head">
          <div><h3 id="ic-imp-title" className="ic-m0">Importar hallazgos desde Excel</h3><div className="ic-sm">Formato de importación · el sistema asigna folio consecutivo automáticamente</div></div>
          <button className="btn btn-secondary btn-icon" aria-label="Cerrar" onClick={onClose}><Icon d="M18 6 6 18M6 6l12 12" size={16} sw={1.7} /></button>
        </div>
        <div className="ic-scroll ic-imp-body">
          <input ref={input} type="file" accept=".xlsx,.xls,.csv" className="ic-hidden" tabIndex={-1} onChange={onFile} />
          {!rows ? (
            <div>
              <button className="blueprint ic-hover ic-drop" onClick={() => input.current.click()}>
                <Corners />
                <div className="ic-drop-inner">
                  <Icon d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" size={38} sw={1.3} className="ic-drop-icon" />
                  <div className="ic-drop-title">Haz clic para seleccionar tu archivo .xlsx</div>
                  <div className="ic-drop-sub">Se leerá y mapeará contra las columnas del formato F02</div>
                </div>
              </button>
              <div className="ic-center"><button className="btn btn-ghost ic-btn-xs" onClick={() => { setRows(SAMPLE); setFileName('F02_ejemplo.xlsx'); }}>o usar datos de ejemplo (4 filas)</button></div>
              <div className="ic-mt18">
                <Kicker>Columnas esperadas del archivo</Kicker>
                <div className="ic-tags">{IMPORT_MAP.map((m) => <span key={m.excel} className="tag tag-neutral">{m.excel}</span>)}</div>
              </div>
            </div>
          ) : (
            <div>
              <div className="blueprint ic-file">
                <Corners />
                <Icon d="M14 3v4a1 1 0 0 0 1 1h4M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z" size={20} className="ic-accent" />
                <div className="ic-file-text"><strong>{fileName}</strong> — se detectaron <strong>{rows.length}</strong> filas válidas. El sistema asignará folio consecutivo a partir de <strong className="ic-accent">HAL-2026-{pad(nextNum + 1)}</strong>.</div>
              </div>
              <div className="ic-mt16">
                <Kicker>Mapeo de columnas · Excel → sistema</Kicker>
                <div className="ic-map">
                  {IMPORT_MAP.map((m) => (
                    <div key={m.excel} className="ic-map-row">
                      <span className={'ic-map-dot' + (m.ok ? '' : ' is-off')} />
                      <span className="ic-map-from">{m.excel}</span>
                      <Icon d="M5 12h14M13 6l6 6-6 6" size={12} sw={1.7} className="ic-map-arrow" />
                      <span className={'ic-map-to' + (m.ok ? '' : ' is-off')}>{m.sistema}</span>
                    </div>
                  ))}
                  <div className="ic-map-row is-folio">
                    <span className="ic-map-dot" />
                    <span className="ic-map-from">Folio</span>
                    <span className="ic-map-to">Generado por el sistema (consecutivo)</span>
                  </div>
                </div>
              </div>
              <div className="ic-mt16">
                <Kicker className="ic-kicker-gap">Vista previa</Kicker>
                <div className="blueprint ic-flush">
                  <Corners />
                  <div className="ic-xscroll">
                    <table className="table ic-tbl-import">
                      <thead><tr><th className="ic-th-folio">Folio (sistema)</th><th>Fecha</th><th>Área / Edificio</th><th>Elemento</th><th className="ic-th-hall">Hallazgo</th><th>Prioridad</th></tr></thead>
                      <tbody>
                        {rows.map((p, i) => (
                          <tr key={i}>
                            <td className="ic-td-folio">INF-2026-{pad(nextNum + i + 1)}</td>
                            <td className="ic-nowrap ic-mute">{p.fecha}</td>
                            <td className="ic-nowrap"><div>{p.area}</div><div className="ic-sm">{p.edificio}</div></td>
                            <td className="ic-nowrap">{p.categoria}</td>
                            <td className="ic-td-desc"><div className="ic-clamp2">{p.desc}</div></td>
                            <td><span className={prioClass(p.prio)}>{p.prio}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="ic-imp-foot">
          <span className="ic-sm">Cada fila importada crea Ticket y OT automáticamente (§Automatización)</span>
          <div>
            <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
            {rows && <button className="btn btn-primary" disabled={busy} onClick={doImport}><Icon d="M20 6 9 17l-5-5" sw={1.8} />Importar {rows.length} hallazgos</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
