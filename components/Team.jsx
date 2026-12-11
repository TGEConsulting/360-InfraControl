'use client';
import React from 'react';
import { Card, Kicker, PageHead, mix } from './ui';
import { ROLES, ROLES_EMPRESA } from '@/lib/plans';

async function call(path, opts) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

// Formulario para invitar: genera un enlace de un solo uso (válido 7 días) que se comparte a mano.
export function InviteForm({ onCreate, flash, roles = ROLES_EMPRESA }) {
  const [email, setEmail] = React.useState('');
  const [rol, setRol] = React.useState(roles[roles.length > 1 ? 1 : 0]);
  const [link, setLink] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setLink('');
    try { const { link } = await onCreate({ email: email.trim() || undefined, rol }); setLink(link); setEmail(''); }
    catch (err) { flash(err.message); }
    setBusy(false);
  };
  const copy = async () => { try { await navigator.clipboard.writeText(link); flash('Enlace copiado'); } catch { flash('Selecciona el enlace y cópialo manualmente'); } };
  return (
    <div>
      <form onSubmit={submit} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <label className="field" style={{ fontSize: 13, flex: '1 1 240px' }}>Correo (opcional)
          <input className="input" type="email" placeholder="persona@empresa.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field" style={{ fontSize: 13 }}>Rol
          <select className="input" value={rol} onChange={(e) => setRol(e.target.value)}>{roles.map((r) => <option key={r} value={r}>{ROLES[r]}</option>)}</select>
        </label>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Generando…' : 'Generar enlace'}</button>
      </form>
      {link && (
        <div role="status" style={{ marginTop: 12, padding: 12, border: '1px solid var(--color-accent)', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <input readOnly className="input" aria-label="Enlace de invitación" value={link} onFocus={(e) => e.target.select()} style={{ flex: '1 1 320px', fontSize: 12.5 }} />
          <button className="btn btn-secondary" onClick={copy}>Copiar</button>
          <div style={{ fontSize: 12, color: mix(72), flexBasis: '100%' }}>Un solo uso, vence en 7 días. Envíalo por el medio que prefieras: este enlace solo se muestra ahora.</div>
        </div>
      )}
    </div>
  );
}

export function Team({ me, flash }) {
  const [data, setData] = React.useState(null);
  const load = React.useCallback(() => call('/api/usuarios').then(setData).catch((e) => flash(e.message)), [flash]);
  React.useEffect(() => { load(); }, [load]);
  const patch = async (id, body, msg) => { try { await call('/api/usuarios/' + id, { method: 'PATCH', body: JSON.stringify(body) }); await load(); flash(msg); } catch (e) { flash(e.message); } };
  const revoke = async (id) => { try { await call('/api/usuarios/' + id, { method: 'DELETE' }); await load(); flash('Invitación revocada'); } catch (e) { flash(e.message); } };
  const th = { textAlign: 'left', padding: '8px 10px', fontSize: 12, letterSpacing: '.06em', textTransform: 'uppercase', color: mix(72), fontWeight: 600 };
  const td = { padding: '10px', borderTop: '1px solid var(--color-divider)', fontSize: 13.5 };
  return (
    <section className="ic-screen" style={{ padding: '24px 28px 40px' }}>
      <PageHead title="Equipo y accesos" sub={`Usuarios de ${me.empresa.nombre} · cada persona entra con su propio correo y contraseña`} />
      <Card style={{ padding: 18, marginBottom: 16 }}>
        <Kicker>Invitar a una persona</Kicker>
        <div style={{ marginTop: 10 }}><InviteForm flash={flash} onCreate={(b) => call('/api/usuarios', { method: 'POST', body: JSON.stringify(b) }).then((r) => { load(); return r; })} /></div>
      </Card>
      <Card style={{ padding: 18, marginBottom: 16, overflowX: 'auto' }}>
        <Kicker>Usuarios</Kicker>
        {!data ? <div style={{ padding: 16, color: mix(72) }}>Cargando…</div> : (
          <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 8 }}>
            <thead><tr><th style={th}>Nombre</th><th style={th}>Correo</th><th style={th}>Rol</th><th style={th}>Estado</th></tr></thead>
            <tbody>{data.usuarios.map((u) => {
              const self = u.id === me.user.id;
              return (<tr key={u.id}>
                <td style={td}>{u.nombre}{self && <span style={{ color: mix(72) }}> (tú)</span>}</td>
                <td style={td}>{u.email}</td>
                <td style={td}>{self ? ROLES[u.rol] : <select className="input" aria-label={'Rol de ' + u.nombre} value={u.rol} onChange={(e) => patch(u.id, { rol: e.target.value }, 'Rol actualizado')}>{ROLES_EMPRESA.map((r) => <option key={r} value={r}>{ROLES[r]}</option>)}</select>}</td>
                <td style={td}>{self ? 'Activo' : <button className="btn btn-secondary" onClick={() => patch(u.id, { activo: !u.activo }, u.activo ? 'Acceso desactivado' : 'Acceso reactivado')}>{u.activo ? 'Desactivar' : 'Reactivar'}</button>}{!u.activo && !self && <span style={{ marginLeft: 8, color: mix(72), fontSize: 12 }}>Inactivo</span>}</td>
              </tr>);
            })}</tbody>
          </table>
        )}
      </Card>
      {data?.invitaciones.length > 0 && (
        <Card style={{ padding: 18 }}>
          <Kicker>Invitaciones pendientes</Kicker>
          {data.invitaciones.map((i) => (
            <div key={i.id} style={{ ...td, display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
              <span>{i.email || 'Sin correo asignado'} · {ROLES[i.rol]} · vence {new Date(i.expira).toLocaleDateString('es-MX')}</span>
              <button className="btn btn-secondary" onClick={() => revoke(i.id)}>Revocar</button>
            </div>
          ))}
        </Card>
      )}
    </section>
  );
}
