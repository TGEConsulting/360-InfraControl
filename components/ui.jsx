'use client';
import React from 'react';
import { CircleExclamationPoint, CircleCheck, Clock, Info } from 'lucide-react';
import { Hero } from './BrandArt';

export const mix = (pct) => `color-mix(in srgb,var(--color-text) ${pct >= 70 ? 82 : pct}%,transparent)`;

export const Corners = () => (<><i className="corner tl" /><i className="corner tr" /><i className="corner bl" /><i className="corner br" /></>);

export const Card = ({ children, style, className = '', ...rest }) => (
  <div className={`card blueprint ${className}`} style={style} {...rest}><Corners />{children}</div>
);

export const Kicker = ({ children, style, className = '' }) => <div className={`card-kicker ${className}`} style={style}>{children}</div>;

// Iconos: solo Lucide, trazo de 1.5 px, en 16, 20 o 24 px (manual TGE, sección 5).
export const Ico = ({ i: C, size = 16, className }) => <C size={size} strokeWidth={1.5} aria-hidden="true" className={className} />;

export const PageHead = ({ title, sub, children }) => (
  <div className="ic-pagehead"><Hero title={title} sub={sub}>{children}</Hero></div>
);

// Fila con barra: `cols` es la plantilla de columnas (dato), el resto va en screens.css.
export const BarRow = ({ cols, name, pct, color = 'var(--color-accent)', value, h = 16, dot }) => (
  <div className="ic-barrow" style={{ '--cols': cols }}>
    <span className={'ic-barrow-name' + (dot ? ' has-dot' : '')}>
      {dot && <span className="ic-dot" style={{ '--c': dot }} />}{name}
    </span>
    <div className="ic-bar" style={{ '--bar-h': h + 'px' }}><i style={{ '--w': pct, '--c': color }} /></div>
    <strong>{value}</strong>
  </div>
);

export const Timeline = ({ items }) => (
  <div className="ic-stack">
    {items.map((e, i) => (
      <div key={i} className="ic-tl-item">
        <div className="ic-tl-rail">
          <span className="ic-tl-dot" style={{ '--c': e.color }} />
          <span className="ic-tl-line" />
        </div>
        <div className="ic-tl-body">
          <div className="ic-tl-action">{e.action}</div>
          <div className="ic-tl-note">{e.note}</div>
          <div className="ic-tl-meta">{e.time} · {e.user}</div>
        </div>
      </div>
    ))}
  </div>
);

// Clases de etiqueta para prioridad y estatus (el estilo vive en screens.css).
export const prioClass = (p) => 'tag ' + (p === 'Alta' ? 'ic-tag-err' : p === 'Baja' ? 'ic-tag-ok' : 'ic-tag-warn');
export const statusClass = (s) => 'tag ' + (s === 'Cerrado' ? 'ic-st-cerrado' : s === 'En proceso' ? 'ic-st-proceso' : s === 'Pendiente verificación' ? 'ic-st-pendiente' : 'ic-st-abierto');

// Insignia de estatus como StatusBadge de TGE UI: color + icono + texto, nunca solo color.
const ICONO_ESTATUS = { Cerrado: CircleCheck, 'En proceso': CircleExclamationPoint, 'Pendiente verificación': Clock };
export const StatusTag = ({ s, children }) => {
  const C = ICONO_ESTATUS[s] || Info;
  return <span className={statusClass(s) + ' ic-tag-ico'}><C size={14} strokeWidth={1.5} aria-hidden="true" />{children || s}</span>;
};

// Hace accionable con teclado (Enter / Espacio) un elemento no-botón.
export const clickable = (fn) => ({
  role: 'button', tabIndex: 0, onClick: fn,
  onKeyDown: (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); fn(e); } },
});

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

// Ventanas emergentes accesibles: al abrir lleva el foco adentro, Tab y Shift+Tab
// no salen de la ventana, Esc la cierra y al cerrar el foco vuelve a donde estaba.
export function useFocusTrap(ref, onClose, active = true) {
  const closeRef = React.useRef(onClose);
  closeRef.current = onClose;
  // Se guarda en el render, antes de que autoFocus mueva el foco dentro de la ventana.
  const opener = React.useRef(null);
  const wasActive = React.useRef(false);
  if (active && !wasActive.current && typeof document !== 'undefined') opener.current = document.activeElement;
  wasActive.current = active;

  React.useEffect(() => {
    const box = ref.current;
    if (!active || !box) return undefined;
    const prev = opener.current;
    const items = () => Array.from(box.querySelectorAll(FOCUSABLE)).filter((el) => el.getClientRects().length > 0);
    if (!box.contains(document.activeElement)) (items()[0] || box).focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); closeRef.current && closeRef.current(); return; }
      if (e.key !== 'Tab') return;
      const list = items();
      if (!list.length) { e.preventDefault(); box.focus(); return; }
      const first = list[0], last = list[list.length - 1], cur = document.activeElement;
      if (e.shiftKey && (cur === first || !box.contains(cur))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (cur === last || !box.contains(cur))) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (prev && prev !== document.body && document.contains(prev) && typeof prev.focus === 'function') prev.focus();
    };
  }, [ref, active]);
}

export const Dialog = ({ title, children, onCancel, onOk, okLabel = 'Aceptar', okDisabled }) => {
  const box = React.useRef(null);
  const titleId = React.useId();
  useFocusTrap(box, onCancel);
  return (
    <div className="ic-dlg-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div ref={box} tabIndex={-1} className="card blueprint ic-dlg" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <Corners />
        <h4 id={titleId} className="ic-m0">{title}</h4>
        {children}
        <div className="ic-dlg-actions">
          <button className="btn btn-secondary" onClick={onCancel}>Cancelar</button>
          <button className="btn btn-primary" onClick={onOk} disabled={okDisabled}>{okLabel}</button>
        </div>
      </div>
    </div>
  );
};
