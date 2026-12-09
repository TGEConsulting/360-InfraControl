'use client';
import React from 'react';
import { Corners, Icon } from '@/components/ui';
import { NetworkArt } from '@/components/BrandArt';

export default function Login() {
  const [pw, setPw] = React.useState('');
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const res = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) });
      if (res.ok) { window.location.href = '/app'; return; }
      setErr('Contraseña incorrecta');
    } catch { setErr('No se pudo conectar. Intenta de nuevo.'); }
    setBusy(false);
  };
  return (
    <main className="ic-login" data-theme="dark">
      <NetworkArt seed={21} n={46} />
      <form onSubmit={submit} className="card blueprint elev-lg" style={{ position: 'relative', width: 'min(380px,100%)', padding: 28, background: 'rgba(10,13,36,.82)', backdropFilter: 'blur(10px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Corners />
        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
          <Icon d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-5h6v5M9 11h.01M15 11h.01" size={26} style={{ color: 'var(--color-accent-text)' }} />
          <div style={{ lineHeight: 1.1 }}>
            <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 600, fontSize: 20 }}>InfraControl 360</div>
            <div style={{ fontSize: 11, letterSpacing: '.06em', textTransform: 'uppercase', color: 'color-mix(in srgb,var(--color-text) 72%,transparent)' }}>Lácteos La Quinta</div>
          </div>
        </div>
        <label className="field" style={{ fontSize: 13, display: 'flex', flexDirection: 'column', gap: 6 }}>
          Contraseña de acceso
          <input className="input" type="password" autoFocus autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} aria-invalid={!!err} />
        </label>
        {err && <div role="alert" style={{ fontSize: 13, color: 'var(--err)' }}>{err}</div>}
        <button className="btn btn-primary" type="submit" disabled={busy || !pw}>{busy ? 'Verificando…' : 'Entrar'}</button>
      </form>
    </main>
  );
}
