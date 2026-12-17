'use client';
import React from 'react';
import { TriangleExclamationPoint, CircleCheck, CircleX, Inbox, X } from 'lucide-react';

// Estados de pantalla de TGE UI (manual, sección 7), escritos en JS y con las clases de app/screens.css.
// Mismas piezas que src/components/estados.tsx y toast.tsx de TGEConsulting/TGE-UI.

/** Bloque gris que imita la forma del contenido mientras carga. */
export const Skeleton = ({ className = '' }) => <div aria-hidden="true" className={'ic-skel ' + className} />;

/** Esqueleto con aviso para lectores de pantalla. `forma`: "tabla" o "tablero". */
export function LoadingState({ etiqueta = 'Cargando información', forma = 'tabla', filas = 5 }) {
  return (
    <div role="status" aria-live="polite" className="ic-loading">
      <span className="ic-sr">{etiqueta}</span>
      <Skeleton className="ic-skel-title" />
      {forma === 'tablero' ? (
        <div className="ic-skel-grid">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="ic-skel-tile" />)}</div>
      ) : Array.from({ length: filas }, (_, i) => <Skeleton key={i} className="ic-skel-row" />)}
    </div>
  );
}

/** Pantalla vacía: qué es y cómo empezar. */
export function EmptyState({ titulo, descripcion, accion, icono }) {
  return (
    <div className="ic-empty">
      <span className="ic-empty-icon" aria-hidden="true">{icono || <Inbox size={40} strokeWidth={1.5} />}</span>
      <h3 className="ic-empty-title">{titulo}</h3>
      {descripcion && <p className="ic-empty-text">{descripcion}</p>}
      {accion}
    </div>
  );
}

/** Error en palabras simples con botón para reintentar. */
export function ErrorState({ mensaje, onReintentar }) {
  return (
    <div role="alert" className="ic-error">
      <TriangleExclamationPoint size={32} strokeWidth={1.5} aria-hidden="true" className="ic-error-icon" />
      <p className="ic-error-text">{mensaje}</p>
      {onReintentar && <button type="button" className="btn btn-secondary" onClick={onReintentar}>Reintentar</button>}
    </div>
  );
}

/** Aviso emergente abajo a la derecha, 5 segundos, con botón para cerrarlo. */
export function Toast({ aviso, onClose }) {
  if (!aviso) return null;
  const error = aviso.tipo === 'error';
  const Icono = error ? CircleX : CircleCheck;
  return (
    <div role={error ? 'alert' : 'status'} aria-live={error ? 'assertive' : 'polite'} className={'ic-toast' + (error ? ' is-error' : '')}>
      <Icono size={20} strokeWidth={1.5} aria-hidden="true" className="ic-toast-icon" />
      <span className="ic-toast-text">{aviso.texto}</span>
      <button type="button" className="ic-toast-close" aria-label="Cerrar aviso" onClick={onClose}><X size={16} strokeWidth={1.5} aria-hidden="true" /></button>
    </div>
  );
}

/** Avisos de la app: devuelve [aviso, avisar(texto, tipo), cerrar]. tipo: "exito" (por defecto) o "error". */
export function useAvisos() {
  const [aviso, setAviso] = React.useState(null);
  const timer = React.useRef(null);
  const cerrar = React.useCallback(() => { clearTimeout(timer.current); setAviso(null); }, []);
  const avisar = React.useCallback((texto, tipo) => {
    const t = tipo || (/^(no se pudo|no se detectaron|error|sin permiso)/i.test(String(texto)) ? 'error' : 'exito');
    setAviso({ texto, tipo: t, id: Date.now() });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAviso(null), 5000);
  }, []);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  return [aviso, avisar, cerrar];
}
