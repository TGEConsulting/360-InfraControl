import Logo from './Logo';
import React from 'react';
import { Icon } from './ui';
import { NetworkArt } from './BrandArt';
import Reveal from './Reveal';
import ThemeToggle from './ThemeToggle';
import { SECCIONES, fmtPrecio } from '@/lib/plans';

const MODULES = [
  { icon: 'M9 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3M8 11h8M8 15h6M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z', title: 'Plan de infraestructura', text: 'Fuente única de verdad del plan: cada hallazgo con área, edificio, norma, prioridad y fecha programada.', items: ['Registro y filtros por estatus', 'Búsqueda por área, equipo o norma', 'Importación masiva desde Excel'] },
  { icon: 'M3 4h5v16H3zM10 4h5v10h-5zM17 4h4v13h-4z', title: 'Tablero Kanban', text: 'Mueve los hallazgos entre estatus arrastrando la tarjeta, con ratón o con el dedo.', items: ['Abierto → En proceso', 'Pendiente de verificación → Cerrado', 'Cambios guardados al instante'] },
  { icon: 'M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4zM13 6v12', title: 'Tickets automáticos', text: 'Cada hallazgo genera su ticket con folio consecutivo del sistema, sin capturas duplicadas.', items: ['Folio INF y HAL consecutivos', 'Prioridad Alta, Media o Baja', 'Historial y comentarios'] },
  { icon: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2-2z', title: 'Órdenes de trabajo', text: 'La orden nace con el ticket e incluye un checklist de ejecución que actualiza el avance.', items: ['Checklist de 7 puntos', 'Horas y costo estimado', 'Validación de Inocuidad'] },
  { icon: 'M3 3v18h18M7 15l4-4 3 3 5-6', title: 'Indicadores', text: 'Cumplimiento del plan, hallazgos por área y elementos afectados, calculados en vivo.', items: ['Meta mensual de cumplimiento', 'Mapa de calor por área y prioridad', 'Elementos más frecuentes'] },
  { icon: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8', title: 'Contratistas', text: 'Seguimiento de ejecutores internos y externos: asignados, en proceso y cerrados.', items: ['Cumplimiento por ejecutor', 'Hallazgos por proveedor', 'Carga de trabajo visible'] },
];

const STEPS = [
  ['Registro', 'Capturas el hallazgo o importas el recorrido completo desde Excel.'],
  ['Ticket y OT', 'El sistema asigna folio y crea ticket y orden de trabajo automáticamente.'],
  ['Ejecución', 'El ejecutor avanza el checklist y el estatus pasa a En proceso.'],
  ['Validación y cierre', 'Inocuidad verifica; si aprueba se cierra, si rechaza regresa a ejecución.'],
];

const STATS = [['4', 'estatus de flujo'], ['7', 'puntos de checklist por orden'], ['1 clic', 'ticket y OT automáticos'], ['Excel', 'importación masiva de hallazgos']];

// Paquetes con precios por escrito. Los precios los edita el superadmin; vacío = "Precio por definir".
function Paquetes({ planes }) {
  if (!planes?.length) return null;
  return (
    <section className="lp-section" id="paquetes">
      <div className="lp-wrap">
        <h2 className="lp-h2">Paquetes <em>y precios</em></h2>
        <p className="lp-sub">Cada paquete habilita sus secciones. Puedes cambiar de paquete cuando tu planta lo necesite.</p>
        <div className="lp-cards">
          {planes.map((p) => (
            <article key={p.id} className="lp-card lp-plan">
              <h3>{p.nombre}</h3>
              <p className="lp-precio">{p.precio_mensual != null ? <><b>{fmtPrecio(p.precio_mensual)}</b> MXN + IVA al mes</> : <b>Precio por definir</b>}</p>
              {p.precio_anual != null && <p className="lp-precio-anual">o {fmtPrecio(p.precio_anual)} MXN + IVA al año</p>}
              {p.nota && <p className="lp-precio-nota">{p.nota}</p>}
              <ul>{p.secciones.map((k) => <li key={k}>{SECCIONES[k] || k}</li>)}</ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Landing({ planes = [], prueba = null }) {
  return (
    <div className="lp">
      <Reveal />
      <header className="lp-nav">
        <a className="lp-brand" href="/" aria-label="InfraControl 360">
          <Logo dark height={62} />
          <span className="lp-prod">InfraControl 360</span>
        </a>
        <nav className="lp-links" aria-label="Principal">
          <a href="#modulos">Módulos</a><a href="#flujo">Flujo</a>{planes.length > 0 && <a href="#paquetes">Paquetes</a>}<a href="#contacto">Contacto</a>
          <a className="lp-btn lp-btn-outline" href="/login">Iniciar sesión</a>
          <ThemeToggle className="lp-theme" />
        </nav>
      </header>

      <section className="lp-hero">
        <div className="lp-hero-bg" aria-hidden="true" />
        <NetworkArt seed={33} n={40} />
        <div className="lp-wrap lp-hero-body">
          <p className="lp-eyebrow">Para plantas de alimentos</p>
          <h1>Tu infraestructura, bajo control.</h1>
          <p className="lp-lead">Hallazgos, tickets, órdenes de trabajo e indicadores del plan de infraestructura en una sola plataforma, con datos en vivo.</p>
          <div className="lp-cta">
            {prueba ? (<>
              <a className="lp-btn lp-btn-amber" href="/prueba">Prueba gratis {prueba.dias} días</a>
              <a className="lp-btn lp-btn-white" href="/login">Acceder a la plataforma</a>
            </>) : (<>
              <a className="lp-btn lp-btn-amber" href="/login">Acceder a la plataforma</a>
              <a className="lp-btn lp-btn-white" href="#modulos">Ver módulos</a>
            </>)}
          </div>
        </div>
      </section>

      <section className="lp-stats" aria-label="En cifras">
        <div className="lp-wrap lp-stats-grid">
          {STATS.map(([n, t]) => (<div key={t}><b>{n}</b><span>{t}</span></div>))}
        </div>
      </section>

      <section className="lp-section" id="modulos">
        <div className="lp-wrap">
          <h2 className="lp-h2">Una plataforma. <em>Todo el ciclo del hallazgo.</em></h2>
          <p className="lp-sub">InfraControl 360 reúne lo que mantenimiento e inocuidad necesitan para operar con orden y sin papeles.</p>
          <div className="lp-cards">
            {MODULES.map((m) => (
              <article key={m.title} className="lp-card">
                <span className="lp-ico"><Icon d={m.icon} size={22} sw={1.7} /></span>
                <h3>{m.title}</h3>
                <p>{m.text}</p>
                <ul>{m.items.map((i) => <li key={i}>{i}</li>)}</ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-photo" aria-label="Planta">
        <div className="lp-wrap lp-photo-body">
          <h2>Inocuidad e infraestructura, de la mano.</h2>
          <p>Cada hallazgo queda ligado a su norma, su responsable y su validación de Inocuidad, para que el cierre sea verificable.</p>
        </div>
      </section>

      <section className="lp-section lp-alt" id="flujo">
        <div className="lp-wrap">
          <h2 className="lp-h2">Del hallazgo al cierre <em>en 4 pasos</em></h2>
          <ol className="lp-steps">
            {STEPS.map(([t, d], i) => (<li key={t}><span>{i + 1}</span><h3>{t}</h3><p>{d}</p></li>))}
          </ol>
        </div>
      </section>

      <Paquetes planes={planes} />

      <section className="lp-final" id="contacto">
        <NetworkArt seed={5} n={26} />
        <div className="lp-wrap lp-final-body">
          <h2>¿Listo para ver tu plan de infraestructura en vivo?</h2>
          <p>{prueba ? `Pruébalo gratis ${prueba.dias} días o entra con tu correo y contraseña.` : 'Entra con tu correo y contraseña.'}</p>
          <div className="lp-cta" style={{ justifyContent: 'center', marginTop: 0 }}>
            {prueba && <a className="lp-btn lp-btn-amber" href="/prueba">Prueba gratis →</a>}
            <a className={prueba ? 'lp-btn lp-btn-white' : 'lp-btn lp-btn-amber'} href="/login">Iniciar sesión →</a>
          </div>
        </div>
      </section>

      <footer className="lp-foot">
        <div className="lp-wrap">
          <span>© 2026 InfraControl 360</span>
          <span id="creditos">Fotografías: <a href="https://unsplash.com" target="_blank" rel="noopener noreferrer">Unsplash</a></span>
        </div>
      </footer>
    </div>
  );
}
