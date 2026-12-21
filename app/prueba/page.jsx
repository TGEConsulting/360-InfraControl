'use client';
import React from 'react';
import Logo from '@/components/Logo';
import ThemeToggle from '@/components/ThemeToggle';
import { Corners } from '@/components/ui';
import { NetworkArt } from '@/components/BrandArt';

const lbl = { fontSize: 13, display: 'flex', flexDirection: 'column', gap: 6 };
const nota = { fontSize: 12, color: 'color-mix(in srgb,var(--color-text) 72%,transparent)' };

async function post(path, body) {
  const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'No se pudo completar'), { campo: d.campo });
  return d;
}

// Alta propia: datos de la empresa y del administrador → código por correo → cuenta creada con sesión iniciada.
export default function Prueba() {
  const [info, setInfo] = React.useState(null);
  const [f, setF] = React.useState({ empresa: '', nombre: '', email: '', telefono: '', pw: '', pw2: '' });
  const [alta, setAlta] = React.useState(null); // { alta_id, email }
  const [codigo, setCodigo] = React.useState('');
  const [err, setErr] = React.useState({ msg: '', campo: '' });
  const [aviso, setAviso] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => { fetch('/api/prueba').then((r) => r.json()).then(setInfo).catch(() => setInfo({ disponible: false, mensaje: 'No se pudo conectar. Intenta de nuevo.' })); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const fallo = (x) => setErr({ msg: x.message, campo: x.campo || '' });

  const registrar = async (e) => {
    e.preventDefault(); setErr({ msg: '', campo: '' });
    if (f.pw.length < 10) return setErr({ msg: 'La contraseña debe tener al menos 10 caracteres', campo: 'password' });
    if (f.pw !== f.pw2) return setErr({ msg: 'Las contraseñas no coinciden', campo: 'password' });
    setBusy(true);
    try {
      const d = await post('/api/prueba', { empresa: f.empresa, nombre: f.nombre, email: f.email, telefono: f.telefono, password: f.pw });
      setAlta(d); setAviso(d.aviso || ''); setCodigo('');
    } catch (x) { fallo(x); }
    setBusy(false);
  };
  const verificar = async (e) => {
    e.preventDefault(); setErr({ msg: '', campo: '' }); setBusy(true);
    try { const d = await post('/api/prueba/verificar', { alta_id: alta.alta_id, codigo }); window.location.href = d.destino || '/app'; return; }
    catch (x) { fallo(x); }
    setBusy(false);
  };
  const reenviar = async () => {
    setErr({ msg: '', campo: '' }); setBusy(true);
    try { await post('/api/prueba/reenviar', { alta_id: alta.alta_id }); setAviso('Te mandamos un código nuevo.'); }
    catch (x) { fallo(x); }
    setBusy(false);
  };
  const inv = (c) => (err.campo === c ? true : undefined);

  return (
    <main className="ic-login"><ThemeToggle className="btn btn-secondary btn-icon ic-login-theme" />
      <NetworkArt seed={21} n={46} />
      <div className="card blueprint elev-lg ic-login-card" style={{ position: 'relative', width: 'min(460px,100%)', padding: 28, backdropFilter: 'blur(10px)', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Corners />
        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
          <Logo height={50} />
          <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 600, fontSize: 15, letterSpacing: '.04em', textTransform: 'uppercase', paddingLeft: 11, borderLeft: '1px solid var(--color-divider)', color: 'color-mix(in srgb,var(--color-text) 80%,transparent)' }}>Prueba gratis</div>
        </div>
        {!info ? <div aria-busy="true">Cargando…</div>
          : !info.disponible ? (<>
            <div role="status" style={{ fontSize: 14 }}>{info.mensaje}</div>
            <a className="btn btn-secondary" href="/">Volver al inicio</a>
          </>)
          : !alta ? (
            <form onSubmit={registrar} style={{ display: 'flex', flexDirection: 'column', gap: 12 }} noValidate>
              <div style={{ fontSize: 14 }}>Usa InfraControl 360 gratis durante <b>{info.dias} días</b>{info.paquete ? <>, con el paquete {info.paquete}</> : null}. Sin tarjeta.</div>
              <label className="field" style={lbl}>Empresa *<input className="input" autoFocus required maxLength={120} autoComplete="organization" value={f.empresa} onChange={set('empresa')} aria-invalid={inv('empresa')} /></label>
              <label className="field" style={lbl}>Tu nombre completo *<input className="input" required maxLength={120} autoComplete="name" value={f.nombre} onChange={set('nombre')} aria-invalid={inv('nombre')} /></label>
              <label className="field" style={lbl}>Correo de trabajo *<input className="input" type="email" required autoComplete="email" value={f.email} onChange={set('email')} aria-invalid={inv('email')} /></label>
              <label className="field" style={lbl}>Teléfono *<input className="input" type="tel" required autoComplete="tel" placeholder="10 dígitos" value={f.telefono} onChange={set('telefono')} aria-invalid={inv('telefono')} /></label>
              <label className="field" style={lbl}>Contraseña (mínimo 10 caracteres) *<input className="input" type="password" required autoComplete="new-password" value={f.pw} onChange={set('pw')} aria-invalid={inv('password')} /></label>
              <label className="field" style={lbl}>Repite la contraseña *<input className="input" type="password" required autoComplete="new-password" value={f.pw2} onChange={set('pw2')} aria-invalid={inv('password')} /></label>
              {err.msg && <div role="alert" style={{ fontSize: 13, color: 'var(--err)' }}>{err.msg}</div>}
              <button className="btn btn-primary" type="submit" disabled={busy || !f.empresa || !f.nombre || !f.email || !f.telefono || !f.pw}>{busy ? 'Enviando…' : 'Enviarme el código'}</button>
              <div style={nota}>Te mandamos un código a tu correo para confirmarlo. * Campos obligatorios. ¿Ya tienes cuenta? <a href="/login">Inicia sesión</a>.</div>
            </form>
          ) : (
            <form onSubmit={verificar} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 14 }}>Escribe el código de 6 dígitos que mandamos a <b>{alta.email}</b>. Vence en 15 minutos.</div>
              {aviso && <div role="status" style={{ fontSize: 13 }}>{aviso}</div>}
              <label className="field" style={lbl}>Código
                <input className="input" autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" value={codigo}
                  onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))} aria-invalid={err.msg ? true : undefined} style={{ fontSize: 22, letterSpacing: '.3em' }} />
              </label>
              {err.msg && <div role="alert" style={{ fontSize: 13, color: 'var(--err)' }}>{err.msg}</div>}
              <button className="btn btn-primary" type="submit" disabled={busy || codigo.length !== 6}>{busy ? 'Verificando…' : 'Activar mi prueba'}</button>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-secondary" disabled={busy} onClick={reenviar}>Mandar otro código</button>
                <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => { setAlta(null); setErr({ msg: '', campo: '' }); setAviso(''); }}>Corregir mis datos</button>
              </div>
              <div style={nota}>¿No llega? Revisa la carpeta de correo no deseado.</div>
            </form>
          )}
      </div>
    </main>
  );
}
