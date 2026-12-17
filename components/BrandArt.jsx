import React from 'react';

// Paleta de la malla decorativa con la marca TGE (manual de TGE UI): azul claro y verde sobre la banda azul.
// Las claves se conservan; red/amber ya no son rojo ni ámbar porque esos colores quedan solo para estados.
export const BRAND = { navy: '#001A33', navy2: '#002C57', cyan: '#7FB2E5', blue: '#E6EEF7', red: '#0A9643', amber: '#3FBF7A' };

const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const W = 900, H = 300;

// Malla de nodos con aristas curvas (líneas suavizadas). Determinista para no romper la hidratación.
function build(seed, n) {
  const r = rng(seed);
  const pts = Array.from({ length: n }, (_, i) => ({ x: 120 + Math.pow(r(), 0.8) * (W - 90), y: 14 + r() * (H - 28), red: false, i }));
  pts.forEach((p) => { if (p.x > W * 0.74 && p.y > H * 0.5 && r() > 0.25) p.red = true; });
  // Campo de flujo suave: cada nodo tiene una tangente; las curvas salen y llegan siguiendo esa tangente (sin ángulos).
  const tang = (p) => { const a = Math.sin(p.x / 190) * 0.8 + Math.cos(p.y / 95) * 0.55; return { x: Math.cos(a), y: Math.sin(a) }; };
  const edges = new Set();
  pts.forEach((a) => {
    pts.map((b) => ({ b, d: Math.hypot(a.x - b.x, a.y - b.y) })).filter((o) => o.b !== a && o.d < 150).sort((u, v) => u.d - v.d).slice(0, 2).forEach((o) => edges.add(a.i < o.b.i ? `${a.i}-${o.b.i}` : `${o.b.i}-${a.i}`));
  });
  const curve = (a, b) => {
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1, ta = tang(a), tb = tang(b);
    const sa = Math.sign(ta.x * (b.x - a.x) + ta.y * (b.y - a.y)) || 1, sb = Math.sign(tb.x * (b.x - a.x) + tb.y * (b.y - a.y)) || 1;
    const k = len * 0.42, f = (v) => v.toFixed(1);
    return `M${f(a.x)} ${f(a.y)}C${f(a.x + sa * ta.x * k)} ${f(a.y + sa * ta.y * k)} ${f(b.x - sb * tb.x * k)} ${f(b.y - sb * tb.y * k)} ${f(b.x)} ${f(b.y)}`;
  };
  const lines = [...edges].map((e, k) => { const [i, j] = e.split('-').map(Number); return { d: curve(pts[i], pts[j]), red: (pts[i].red && pts[j].red) || (pts[i].red !== pts[j].red && k % 3 === 0) }; });
  // Manchas de luz difusas (en lugar de facetas triangulares)
  const glows = Array.from({ length: 5 }, () => { const a = pts[Math.floor(r() * n)]; return { x: a.x, y: a.y, r: 38 + r() * 34, red: a.red }; });
  return { pts, lines, glows };
}

export function NetworkArt({ seed = 7, n = 30, style }) {
  const { pts, lines, glows } = React.useMemo(() => build(seed, n), [seed, n]);
  const id = `na${seed}`;
  return (
    <svg className="ic-art" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false" style={style}>
      <defs>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={BRAND.cyan} /><stop offset="1" stopColor={BRAND.blue} /></linearGradient>
        <linearGradient id={`${id}r`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={BRAND.red} /><stop offset="1" stopColor={BRAND.amber} /></linearGradient>
        <filter id={`${id}g`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.6" /></filter>
        <filter id={`${id}b`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14" /></filter>
      </defs>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <g filter={`url(#${id}b)`}>{glows.map((g, i) => <circle key={'b' + i} cx={g.x.toFixed(1)} cy={g.y.toFixed(1)} r={g.r.toFixed(1)} fill={g.red ? BRAND.red : BRAND.blue} opacity="0.14" />)}</g>
        <g filter={`url(#${id}g)`} opacity="0.4">{lines.map((l, i) => <path key={'g' + i} d={l.d} stroke={`url(#${id}${l.red ? 'r' : 'c'})`} strokeWidth="3" />)}</g>
        {lines.map((l, i) => <path key={'l' + i} d={l.d} stroke={`url(#${id}${l.red ? 'r' : 'c'})`} strokeWidth="0.8" opacity="0.7" />)}
      </g>
      {pts.map((p, i) => (
        <g key={'p' + i} className="ic-node" style={{ animationDelay: `${(i % 7) * 0.6}s` }}>
          <circle cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r="6" fill={p.red ? BRAND.red : BRAND.cyan} opacity="0.2" filter={`url(#${id}g)`} />
          <circle cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r={i % 5 === 0 ? 2.2 : 1.5} fill={i % 9 === 0 ? BRAND.amber : p.red ? BRAND.red : BRAND.cyan} />
        </g>
      ))}
      <g fill={BRAND.amber} opacity="0.35" fontFamily="var(--font-heading), monospace" fontSize="13">
        <text x="560" y="40">1 0 1 1 0</text><text x="700" y="268">0 1 0</text><text x="402" y="276">1 0 0 1</text>
      </g>
    </svg>
  );
}

// Banda de marca: fondo navy con malla curva, texto claro (tema oscuro local para sus controles).
export function Hero({ title, sub, children, big }) {
  return (
    <div className="ic-hero" data-theme="dark" style={{ minHeight: big ? 150 : 108 }}>
      <NetworkArt seed={big ? 11 : 7} />
      <div className="ic-hero-body">
        <div style={{ minWidth: 0 }}>
          <h2 style={{ margin: 0, color: '#fff' }}>{title}</h2>
          {sub && <p style={{ margin: '4px 0 0', fontSize: 13, color: 'rgba(255,255,255,.78)' }}>{sub}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}
