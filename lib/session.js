import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { COOKIE, verifyToken } from '@/lib/auth';
import { permsOf, REGLAS } from '@/lib/plans';
import { estadoPrueba } from '@/lib/prueba';

// Carga usuario + empresa desde la base en cada petición: desactivar a alguien surte efecto de inmediato.
export const EMPRESA_COOKIE = 'ic360_empresa';

export async function getSession() {
  const uid = await verifyToken(cookies().get(COOKIE)?.value);
  if (!uid || !/^[0-9a-f-]{36}$/.test(uid)) return null;
  const rows = await sql`
    SELECT u.id, u.email, u.nombre, u.rol, u.empresa_id, e.nombre AS empresa, e.activa AS empresa_activa,
           p.nombre AS plan, e.secciones,
           -- to_jsonb tolera que aún no existan las columnas (migraciones sin aplicar)
           to_jsonb(e)->>'prueba_vence' AS prueba_vence, to_jsonb(e)->>'suscripcion_estado' AS suscripcion_estado
    FROM usuarios u LEFT JOIN empresas e ON e.id = u.empresa_id LEFT JOIN planes p ON p.id = e.plan_id
    WHERE u.id = ${uid} AND u.activo`;
  const r = rows[0];
  if (!r || (r.rol !== 'superadmin' && !r.empresa_activa)) return null;
  const user = { id: r.id, email: r.email, nombre: r.nombre, rol: r.rol };
  if (r.rol === 'superadmin') {
    // El superadmin elige en qué empresa trabaja (cookie validada contra la base); dentro actúa con permisos de administrador.
    const eid = cookies().get(EMPRESA_COOKIE)?.value;
    const [e] = eid && /^[0-9a-f-]{36}$/.test(eid) ? await sql`
      SELECT e.id, e.nombre, p.nombre AS plan, e.secciones,
             to_jsonb(e)->>'prueba_vence' AS prueba_vence, to_jsonb(e)->>'suscripcion_estado' AS suscripcion_estado
      FROM empresas e JOIN planes p ON p.id = e.plan_id WHERE e.id = ${eid}` : [];
    return {
      user, viaSuper: true,
      empresa: e ? { id: e.id, nombre: e.nombre, plan: e.plan, secciones: e.secciones, prueba: estadoPrueba(e.prueba_vence, e.suscripcion_estado) } : null,
      perms: permsOf('admin'),
    };
  }
  return {
    user, viaSuper: false,
    empresa: { id: r.empresa_id, nombre: r.empresa, plan: r.plan, secciones: r.secciones, prueba: estadoPrueba(r.prueba_vence, r.suscripcion_estado) },
    perms: permsOf(r.rol),
  };
}

const err = (error, status) => NextResponse.json({ error }, { status });
export const SIN_SECCION = 'Esta sección no está incluida en el paquete de tu empresa';
// Devuelve { s } si hay sesión de empresa, o { res } con la respuesta de error.
// check: permiso del rol. regla: clave de REGLAS; exige que la empresa tenga contratada la sección (se lee de la base en cada petición).
// Con la prueba gratis vencida o la suscripción terminada (ver estadoPrueba), solo responden las rutas marcadas con { aunVencida: true } (Suscripción).
export const PRUEBA_VENCIDA = 'Tu prueba gratis terminó. Elige un paquete en Suscripción para seguir usando InfraControl 360.';
export const SUSCRIPCION_TERMINADA = 'La suscripción de tu empresa terminó (cancelada o sin pago). Tus datos siguen guardados: elige un paquete en Suscripción para seguir usando InfraControl 360.';
export async function requireEmpresa(check, regla, { aunVencida = false } = {}) {
  const s = await getSession();
  if (!s) return { res: err('No autenticado', 401) };
  if (!s.empresa) return { res: err(s.viaSuper ? 'Elige una empresa en el panel de superadmin' : 'Esta cuenta no pertenece a una empresa', 403) };
  if (!aunVencida && !s.viaSuper && s.empresa.prueba?.vencida) {
    return { res: err(s.empresa.prueba.motivo === 'suscripcion' ? SUSCRIPCION_TERMINADA : PRUEBA_VENCIDA, 402) };
  }
  if (regla && !REGLAS[regla](s.empresa.secciones)) return { res: err(SIN_SECCION, 403) };
  if (check && !check(s)) return { res: err('Tu rol no permite esta acción', 403) };
  return { s };
}
export async function requireSuper() {
  const s = await getSession();
  if (!s) return { res: err('No autenticado', 401) };
  if (s.user.rol !== 'superadmin') return { res: err('Solo el superadmin puede hacer esto', 403) };
  return { s };
}
export { err };
