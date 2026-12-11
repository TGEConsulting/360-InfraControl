import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { COOKIE, verifyToken } from '@/lib/auth';
import { effectiveSections, permsOf } from '@/lib/plans';

// Carga usuario + empresa desde la base en cada petición: desactivar a alguien surte efecto de inmediato.
export async function getSession() {
  const uid = await verifyToken(cookies().get(COOKIE)?.value);
  if (!uid || !/^[0-9a-f-]{36}$/.test(uid)) return null;
  const rows = await sql`
    SELECT u.id, u.email, u.nombre, u.rol, u.empresa_id, e.nombre AS empresa, e.activa AS empresa_activa,
           p.id AS plan_id, p.nombre AS plan, p.secciones AS plan_secc, e.secciones_extra, e.secciones_quitadas
    FROM usuarios u LEFT JOIN empresas e ON e.id = u.empresa_id LEFT JOIN planes p ON p.id = e.plan_id
    WHERE u.id = ${uid} AND u.activo`;
  const r = rows[0];
  if (!r || (r.rol !== 'superadmin' && !r.empresa_activa)) return null;
  return {
    user: { id: r.id, email: r.email, nombre: r.nombre, rol: r.rol },
    empresa: r.empresa_id ? { id: r.empresa_id, nombre: r.empresa, plan: r.plan, secciones: effectiveSections(r.plan_secc, r.secciones_extra, r.secciones_quitadas) } : null,
    perms: permsOf(r.rol),
  };
}

const err = (error, status) => NextResponse.json({ error }, { status });
// Devuelve { s } si hay sesión de empresa, o { res } con la respuesta de error.
export async function requireEmpresa(check) {
  const s = await getSession();
  if (!s) return { res: err('No autenticado', 401) };
  if (!s.empresa) return { res: err('Esta cuenta no pertenece a una empresa', 403) };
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
