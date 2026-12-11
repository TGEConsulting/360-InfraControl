'use client';
import React from 'react';
import Logo from '@/components/Logo';
import ThemeToggle from '@/components/ThemeToggle';
import { Corners } from '@/components/ui';
import { NetworkArt } from '@/components/BrandArt';

export default function Invitacion({ params }) {
  const [inv, setInv] = React.useState(null);
  const [fatal, setFatal] = React.useState('');
  const [f, setF] = React.useState({ nombre: '', email: '', pw: '', pw2: '' });
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const url = '/api/invitaciones/' + params.token;
  React.useEffect(() => { fetch(url).then(async (r) => { const d = await r.json(); r.ok ? setInv(d) : setFatal(d.error); }).catch(() => setFatal('No se pudo conectar')); }, [url]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (f.pw.length < 10) return setErr('La contraseña debe tener al menos 10 caracteres');
    if (f.pw !== f.pw2) return setErr('Las contraseñas no coinciden');
    setBusy(true);
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nombre: f.nombre, email: f.email, password: f.pw }) });
      if (r.ok) { window.location.href = '/login'; return; }
      setErr((await r.json()).error || 'No se pudo crear la cuenta');
    } catch { setErr('No se pudo conectar'); }
    setBusy(false);
  };
  const lbl = { fontSize: 13, display: 'flex', flexDirection: 'column', gap: 6 };
  return (
    <main className="ic-login"><ThemeToggle className="btn btn-secondary btn-icon ic-login-theme" />
      <NetworkArt seed={21} n={46} />
      <form onSubmit={submit} className="card blueprint elev-lg ic-login-card" style={{ position: 'relative', width: 'min(420px,100%)', padding: 28, backdropFilter: 'blur(10px)', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Corners />
        <Logo height={50} />
        {fatal ? <div role="alert" style={{ fontSize: 14 }}>{fatal}. Pide una invitación nueva a tu administrador.</div> : !inv ? <div>Verificando invitación…</div> : (<>
          <div style={{ fontSize: 14 }}>Te invitaron {inv.empresa ? <>a <b>{inv.empresa}</b></> : 'como superadmin'} con el rol <b>{inv.rol}</b>. Crea tu acceso:</div>
          <label className="field" style={lbl}>Nombre completo<input className="input" autoFocus value={f.nombre} onChange={set('nombre')} /></label>
          {!inv.email ? <label className="field" style={lbl}>Correo<input className="input" type="email" autoComplete="username" value={f.email} onChange={set('email')} /></label>
            : <div style={{ fontSize: 13 }}>Correo: <b>{inv.email}</b></div>}
          <label className="field" style={lbl}>Contraseña (mínimo 10 caracteres)<input className="input" type="password" autoComplete="new-password" value={f.pw} onChange={set('pw')} /></label>
          <label className="field" style={lbl}>Repite la contraseña<input className="input" type="password" autoComplete="new-password" value={f.pw2} onChange={set('pw2')} /></label>
          {err && <div role="alert" style={{ fontSize: 13, color: 'var(--err)' }}>{err}</div>}
          <button className="btn btn-primary" disabled={busy || !f.nombre || !f.pw}>{busy ? 'Creando…' : 'Crear cuenta'}</button>
        </>)}
      </form>
    </main>
  );
}
