'use client';
import Logo from '@/components/Logo';
import ThemeToggle from '@/components/ThemeToggle';
import React from 'react';
import { Corners } from '@/components/ui';
import { NetworkArt } from '@/components/BrandArt';
import { LogIn, TriangleExclamationPoint } from 'lucide-react';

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
      <form onSubmit={submit} className="card blueprint elev-lg ic-login-card ic-login-form" noValidate>
        <Corners />
        <div className="ic-login-head">
          <Logo height={50} />
          <div className="ic-login-product">InfraControl 360</div>
        </div>
        <div className="field">
          <label htmlFor="login-email">Correo <span className="ic-req" aria-hidden="true">*</span></label>
          <input id="login-email" className="input" type="email" required aria-required="true" autoFocus autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="login-pw">Contraseña <span className="ic-req" aria-hidden="true">*</span></label>
          <input id="login-pw" className="input" type="password" required aria-required="true" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} aria-invalid={!!err} aria-describedby={err ? 'login-err' : undefined} />
          {err && <div id="login-err" role="alert" className="ic-login-error"><TriangleExclamationPoint size={16} strokeWidth={1.5} aria-hidden="true" />{err}</div>}
        </div>
        <button className="btn btn-primary" type="submit" disabled={busy || !email || !pw}><LogIn size={16} strokeWidth={1.5} aria-hidden="true" />{busy ? 'Verificando…' : 'Entrar'}</button>
        <div className="ic-login-note">¿Sin cuenta? <a href="/prueba">Prueba gratis</a> o pide a tu administrador un enlace de invitación.</div>
      </form>
    </main>
  );
}
