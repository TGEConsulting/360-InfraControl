'use client';
import React from 'react';
import { Copy, Link, UserPlus } from 'lucide-react';
import { Card, Kicker, PageHead, Ico } from './ui';
import { LoadingState, EmptyState } from './estados';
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
    catch (err) { flash(err.message, 'error'); }
    setBusy(false);
  };
  const copy = async () => { try { await navigator.clipboard.writeText(link); flash('Enlace copiado'); } catch { flash('Selecciona el enlace y cópialo manualmente'); } };
  return (
    <div>
      <form onSubmit={submit} className="ic-invite-form">
        <div className="field ic-invite-email"><label htmlFor="inv-email">Correo (opcional)</label>
          <input id="inv-email" className="input" type="email" placeholder="persona@empresa.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field"><label htmlFor="inv-rol">Rol</label>
          <select id="inv-rol" className="input" value={rol} onChange={(e) => setRol(e.target.value)}>{roles.map((r) => <option key={r} value={r}>{ROLES[r]}</option>)}</select>
        </div>
        <button className="btn btn-primary" disabled={busy}><Ico i={Link} />{busy ? 'Generando…' : 'Generar enlace'}</button>
      </form>
      {link && (
        <div role="status" className="ic-invite-link">
          <input readOnly className="input ic-invite-link-input" aria-label="Enlace de invitación" value={link} onFocus={(e) => e.target.select()} />
          <button className="btn btn-secondary" onClick={copy}><Ico i={Copy} />Copiar</button>
          <div className="ic-sm ic-full">Un solo uso, vence en 7 días. Envíalo por el medio que prefieras: este enlace solo se muestra ahora.</div>
        </div>
      )}
    </div>
  );
}

export function Team({ me, flash }) {
  const [data, setData] = React.useState(null);
  const load = React.useCallback(() => call('/api/usuarios').then(setData).catch((e) => flash('No se pudieron cargar los usuarios: ' + e.message, 'error')), [flash]);
  React.useEffect(() => { load(); }, [load]);
  const patch = async (id, body, msg) => { try { await call('/api/usuarios/' + id, { method: 'PATCH', body: JSON.stringify(body) }); await load(); flash(msg); } catch (e) { flash(e.message, 'error'); } };
  const revoke = async (id) => { try { await call('/api/usuarios/' + id, { method: 'DELETE' }); await load(); flash('Invitación revocada'); } catch (e) { flash(e.message, 'error'); } };
  return (
    <section className="ic-screen ic-page">
      <PageHead title="Equipo y accesos" sub={`Usuarios de ${me.empresa.nombre} · cada persona entra con su propio correo y contraseña`} />
      <Card className="ic-panel">
        <Kicker>Invitar a una persona</Kicker>
        <div className="ic-mt8"><InviteForm flash={flash} onCreate={(b) => call('/api/usuarios', { method: 'POST', body: JSON.stringify(b) }).then((r) => { load(); return r; })} /></div>
      </Card>
      <Card className="ic-panel ic-xscroll">
        <Kicker>Usuarios</Kicker>
        {!data ? <LoadingState etiqueta="Cargando usuarios" filas={3} /> : !data.usuarios.length ? <EmptyState icono={<UserPlus size={40} strokeWidth={1.5} />} titulo="Aún no hay usuarios" descripcion="Invita a la primera persona con el formulario de arriba." /> : (
          <table className="table ic-mt8">
            <thead><tr><th scope="col">Nombre</th><th scope="col">Correo</th><th scope="col">Rol</th><th scope="col">Estado</th></tr></thead>
            <tbody>{data.usuarios.map((u) => {
              const self = u.id === me.user.id;
              return (<tr key={u.id}>
                <td>{u.nombre}{self && <span className="ic-mute"> (tú)</span>}</td>
                <td>{u.email}</td>
                <td>{self ? ROLES[u.rol] : <select className="input" aria-label={'Rol de ' + u.nombre} value={u.rol} onChange={(e) => patch(u.id, { rol: e.target.value }, 'Rol actualizado')}>{ROLES_EMPRESA.map((r) => <option key={r} value={r}>{ROLES[r]}</option>)}</select>}</td>
                <td>{self ? 'Activo' : <button className="btn btn-secondary" onClick={() => patch(u.id, { activo: !u.activo }, u.activo ? 'Acceso desactivado' : 'Acceso reactivado')}>{u.activo ? 'Desactivar' : 'Reactivar'}</button>}{!u.activo && !self && <span className="ic-sm ic-ml8">Inactivo</span>}</td>
              </tr>);
            })}</tbody>
          </table>
        )}
      </Card>
      {data?.invitaciones.length > 0 && (
        <Card className="ic-panel">
          <Kicker>Invitaciones pendientes</Kicker>
          {data.invitaciones.map((i) => (
            <div key={i.id} className="ic-invite-row">
              <span>{i.email || 'Sin correo asignado'} · {ROLES[i.rol]} · vence {new Date(i.expira).toLocaleDateString('es-MX')}</span>
              <button className="btn btn-secondary" onClick={() => revoke(i.id)}>Revocar</button>
            </div>
          ))}
        </Card>
      )}
    </section>
  );
}
