'use client';
import React from 'react';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';
import { mix } from './ui';
import { Suscripcion } from './Suscripcion';

const fecha = (d) => new Date(d).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' });

// Aviso arriba de la app mientras la empresa está en prueba gratis.
export function BannerPrueba({ prueba, admin, go }) {
  if (!prueba || prueba.pagando || prueba.vencida) return null;
  const d = prueba.dias_restantes;
  return (
    <div role="status" style={{ background: 'var(--color-accent-100)', color: 'var(--color-accent-800)', borderBottom: '1px solid var(--color-divider)', padding: '7px 24px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
      <span>Prueba gratis: {d <= 1 ? 'termina hoy' : `te quedan ${d} días`} (hasta el {fecha(prueba.vence)}).</span>
      {admin ? <button className="btn btn-secondary" style={{ padding: '3px 12px' }} onClick={() => go('suscripcion')}>Elegir paquete</button>
        : <span>Para seguir después, tu administrador elige un paquete.</span>}
    </div>
  );
}

// Pantalla cuando la prueba terminó sin suscripción de pago, o cuando la suscripción se canceló o quedó sin pagar.
// El servidor ya bloquea los datos (402); aquí el administrador elige paquete y los demás ven a quién acudir.
export function PruebaVencida({ me, flash, logout }) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-bg)', color: 'var(--color-text)', fontFamily: 'var(--font-body)' }}>
      <header className="ic-head" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 16, padding: '12px clamp(14px,3vw,28px)', borderBottom: '1px solid var(--color-divider)', background: 'var(--color-surface)' }}>
        <Logo height={44} />
        <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 600, letterSpacing: '.04em', textTransform: 'uppercase', fontSize: 14, paddingLeft: 12, borderLeft: '1px solid var(--color-divider)' }}>{me.empresa.nombre}</span>
        <div style={{ flex: 1 }} />
        <ThemeToggle />
        <button className="btn btn-secondary" onClick={logout}>Salir</button>
      </header>
      <div role="alert" style={{ background: 'var(--warn-bg)', color: 'var(--warn)', padding: '12px clamp(14px,3vw,28px)', fontSize: 14, borderBottom: '1px solid var(--color-divider)' }}>
        {me.empresa.prueba.motivo === 'suscripcion'
          ? 'La suscripción de tu empresa terminó (se canceló o no se pudo cobrar).'
          : `Tu prueba gratis terminó el ${fecha(me.empresa.prueba.vence)}.`} Tus datos siguen guardados.{' '}
        {me.perms.usuarios ? 'Elige un paquete para seguir usando InfraControl 360.' : 'Pide a tu administrador que elija un paquete para seguir.'}
      </div>
      {me.perms.usuarios ? <Suscripcion flash={flash} /> : (
        <section style={{ padding: '40px 28px', maxWidth: 720, color: mix(72), fontSize: 14 }}>
          Cuando tu empresa tenga un paquete, vuelve a entrar con tu correo y contraseña.
        </section>
      )}
    </div>
  );
}
