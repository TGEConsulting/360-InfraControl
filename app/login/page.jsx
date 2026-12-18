'use client';
import Logo from '@/components/Logo';
import ThemeToggle from '@/components/ThemeToggle';
import React from 'react';
import { Corners } from '@/components/ui';
import { NetworkArt } from '@/components/BrandArt';

export default function Login() {
  const [email, setEmail] = React.useState('');
  const [pw, setPw] = React.useState('');
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const res = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pw }) });
      if (res.ok) { window.location.href = (await res.json()).destino || '/app'; return; }
      setErr('Correo o contraseña incorrectos');
    } catch { setErr('No se pudo conectar. Intenta de nuevo.'); }
    setBusy(false);
  };
  return (
    <main className="ic-login"><ThemeToggle className="btn btn-secondary btn-icon ic-login-theme" />
      <NetworkArt seed={21} n={46} />
      <form onSubmit={submit} className="card blueprint elev-lg ic-login-card" style={{ position: 'relative', width: 'min(380px,100%)', padding: 28, backdropFilter: 'blur(10px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Corners />
        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
          <Logo height={50} />
          <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 600, fontSize: 15, letterSpacing: '.04em', textTransform: 'uppercase', paddingLeft: 11, borderLeft: '1px solid var(--color-divider)', color: 'color-mix(in srgb,var(--color-text) 80%,transparent)' }}>InfraControl 360</div>
        </div>
        <label className="field" style={{ fontSize: 13, display: 'flex', flexDirection: 'column', gap: 6 }}>
          Correo
          <input className="input" type="email" autoFocus autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field" style={{ fontSize: 13, display: 'flex', flexDirection: 'column', gap: 6 }}>
          Contraseña
          <input className="input" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} aria-invalid={!!err} />
        </label>
        {err && <div role="alert" style={{ fontSize: 13, color: 'var(--err)' }}>{err}</div>}
        <button className="btn btn-primary" type="submit" disabled={busy || !email || !pw}>{busy ? 'Verificando…' : 'Entrar'}</button>
        <div style={{ fontSize: 12, color: 'color-mix(in srgb,var(--color-text) 72%,transparent)' }}>¿Sin cuenta? <a href="/prueba">Prueba gratis</a> o pide a tu administrador un enlace de invitación.</div>
      </form>
    </main>
  );
}
