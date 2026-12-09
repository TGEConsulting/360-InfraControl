import React from 'react';

// Paleta corporativa (muestreada de la imagen de referencia)
export const BRAND = { navy: '#0a0b26', navy2: '#101540', cyan: '#31cdd7', blue: '#187ed9', red: '#db1a36', amber: '#f1a04f' };

const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const W = 900, H = 300;

// Malla de nodos con aristas curvas (líneas suavizadas). Determinista para no romper la hidratación.
function build(seed, n) {
  const r = rng(seed);
  const pts = Array.from({ length: n }, (_, i) => ({ x: 120 + Math.pow(r(), 0.8) * (W - 90), y: 14 + r() * (H - 28), red: false, i }));
  pts.forEach((p) => { if (p.x > W * 0.74 && p.y > H * 0.5 && r() > 0.25) p.red = true; });
  const edges = new Set();
  pts.forEach((a) => {
    pts.map((b) => ({ b, d: Math.hypot(a.x - b.x, a.y - b.y) })).filter((o) => o.b !== a).sort((u, v) => u.d - v.d).slice(0, 3).forEach((o) => edges.add(a.i < o.b.i ? `${a.i}-${o.b.i}` : `${o.b.i}-${a.i}`));
  });
  const curve = (a, b, k) => {
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    const off = len * 0.2 * (k % 2 ? 1 : -1);
    return `M${a.x.toFixed(1)} ${a.y.toFixed(1)}Q${(mx - (dy / len) * off).toFixed(1)} ${(my + (dx / len) * off).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  };
  const lines = [...edges].map((e, k) => { const [i, j] = e.split('-').map(Number); return { d: curve(pts[i], pts[j], k + i), red: (pts[i].red && pts[j].red) || (pts[i].red !== pts[j].red && k % 3 === 0) }; });
  const facets = [];
  for (let k = 0; k < 9; k++) {
    const a = pts[Math.floor(r() * n)];
    const near = pts.filter((b) => b !== a).map((b) => ({ b, d: Math.hypot(a.x - b.x, a.y - b.y) })).sort((u, v) => u.d - v.d).slice(0, 2);
    if (near.length === 2) { const [b, c] = [near[0].b, near[1].b]; facets.push({ d: `M${a.x.toFixed(1)} ${a.y.toFixed(1)}Q${((a.x + b.x) / 2 + 6).toFixed(1)} ${((a.y + b.y) / 2 - 6).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}Q${((b.x + c.x) / 2 - 6).toFixed(1)} ${((b.y + c.y) / 2 + 6).toFixed(1)} ${c.x.toFixed(1)} ${c.y.toFixed(1)}Q${((c.x + a.x) / 2 + 5).toFixed(1)} ${((c.y + a.y) / 2 + 5).toFixed(1)} ${a.x.toFixed(1)} ${a.y.toFixed(1)}Z`, red: a.red }); }
  }
  return { pts, lines, facets };
}

export function NetworkArt({ seed = 7, n = 30, style }) {
  const { pts, lines, facets } = React.useMemo(() => build(seed, n), [seed, n]);
  const id = `na${seed}`;
  return (
    <svg className="ic-art" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false" style={style}>
      <defs>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={BRAND.cyan} /><stop offset="1" stopColor={BRAND.blue} /></linearGradient>
        <linearGradient id={`${id}r`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={BRAND.red} /><stop offset="1" stopColor={BRAND.amber} /></linearGradient>
        <filter id={`${id}g`} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.4" /></filter>
      </defs>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {facets.map((f, i) => <path key={'f' + i} d={f.d} fill={`url(#${id}${f.red ? 'r' : 'c'})`} opacity="0.1" />)}
        <g filter={`url(#${id}g)`} opacity="0.65">{lines.map((l, i) => <path key={'g' + i} d={l.d} stroke={`url(#${id}${l.red ? 'r' : 'c'})`} strokeWidth="2.4" />)}</g>
        {lines.map((l, i) => <path key={'l' + i} d={l.d} stroke={`url(#${id}${l.red ? 'r' : 'c'})`} strokeWidth="1" opacity="0.9" />)}
      </g>
      {pts.map((p, i) => (
        <g key={'p' + i} className="ic-node" style={{ animationDelay: `${(i % 7) * 0.6}s` }}>
          <circle cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r="5" fill={p.red ? BRAND.red : BRAND.cyan} opacity="0.22" filter={`url(#${id}g)`} />
          <circle cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r={i % 5 === 0 ? 2.6 : 1.8} fill={i % 9 === 0 ? BRAND.amber : p.red ? BRAND.red : BRAND.cyan} />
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
