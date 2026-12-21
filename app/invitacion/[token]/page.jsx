'use client';
import React from 'react';
import Logo from '@/components/Logo';
import ThemeToggle from '@/components/ThemeToggle';
import { Corners } from '@/components/ui';
import { NetworkArt } from '@/components/BrandArt';
import { TriangleExclamationPoint, UserPlus } from 'lucide-react';
import { LoadingState, ErrorState } from '@/components/estados';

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
  return (
    <main className="ic-login"><ThemeToggle className="btn btn-secondary btn-icon ic-login-theme" />
      <NetworkArt seed={21} n={46} />
      <form onSubmit={submit} className="card blueprint elev-lg ic-login-card ic-login-form is-wide" noValidate>
        <Corners />
        <Logo height={50} />
        {fatal ? <ErrorState mensaje={`${fatal}. Pide una invitación nueva a tu administrador.`} /> : !inv ? <LoadingState etiqueta="Verificando invitación" filas={2} /> : (<>
          <div className="ic-text">Te invitaron {inv.empresa ? <>a <b>{inv.empresa}</b></> : 'como superadmin'} con el rol <b>{inv.rol}</b>. Crea tu acceso:</div>
          <div className="field"><label htmlFor="inv-nombre">Nombre completo <span className="ic-req" aria-hidden="true">*</span></label><input id="inv-nombre" className="input" required aria-required="true" autoFocus value={f.nombre} onChange={set('nombre')} /></div>
          {!inv.email ? <div className="field"><label htmlFor="inv-correo">Correo <span className="ic-req" aria-hidden="true">*</span></label><input id="inv-correo" className="input" type="email" required aria-required="true" autoComplete="username" value={f.email} onChange={set('email')} /></div>
            : <div className="ic-text">Correo: <b>{inv.email}</b></div>}
          <div className="field"><label htmlFor="inv-pw">Contraseña (mínimo 10 caracteres) <span className="ic-req" aria-hidden="true">*</span></label><input id="inv-pw" className="input" type="password" required aria-required="true" autoComplete="new-password" value={f.pw} onChange={set('pw')} /></div>
          <div className="field"><label htmlFor="inv-pw2">Repite la contraseña <span className="ic-req" aria-hidden="true">*</span></label><input id="inv-pw2" className="input" type="password" required aria-required="true" autoComplete="new-password" value={f.pw2} onChange={set('pw2')} aria-invalid={!!err} aria-describedby={err ? 'inv-err' : undefined} />
            {err && <div id="inv-err" role="alert" className="ic-login-error"><TriangleExclamationPoint size={16} strokeWidth={1.5} aria-hidden="true" />{err}</div>}</div>
          <button className="btn btn-primary" disabled={busy || !f.nombre || !f.pw}><UserPlus size={16} strokeWidth={1.5} aria-hidden="true" />{busy ? 'Creando…' : 'Crear cuenta'}</button>
        </>)}
      </form>
    </main>
  );
}
