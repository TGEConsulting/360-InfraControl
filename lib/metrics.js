// Cálculos de las secciones Indicadores y Contratistas. Corren en el servidor, detrás del candado de cada sección.
const countBy = (R, f) => { const o = {}; R.forEach((x) => { const k = f(x); o[k] = (o[k] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
const cerrados = (R, f) => R.filter((x) => f(x) && x.estatus === 'Cerrado').length;

export function calcIndicadores(R) {
  const n = (s) => R.filter((x) => x.estatus === s).length;
  const areas = countBy(R, (x) => x.area);
  return {
    total: R.length,
    cerrados: n('Cerrado'), enProceso: n('En proceso'), pendiente: n('Pendiente verificación'),
    alta: R.filter((x) => x.prio === 'Alta').length,
    elementoTop: countBy(R, (x) => x.categoria)[0] || null,
    areaTop: areas[0] || null,
    // [área, hallazgos, cerrados]
    areas: areas.slice(0, 5).map(([a, c]) => [a, c, cerrados(R, (x) => x.area === a)]),
    edificios: countBy(R, (x) => x.edificio).slice(0, 4),
  };
}

export const PIE = 'Proveedor Imp-Rex';
export function calcContratistas(R) {
  const quien = (x) => x.proveedor || x.ejecutor;
  const pie = R.filter((x) => x.proveedor === PIE);
  return {
    pie: { asignados: pie.length, cerrados: pie.filter((x) => x.estatus === 'Cerrado').length, enProceso: pie.filter((x) => x.estatus === 'En proceso').length },
    // [ejecutor, hallazgos, cerrados]
    ejecutores: countBy(R, quien).slice(0, 5).map(([n, c]) => [n, c, cerrados(R, (x) => quien(x) === n)]),
  };
}
