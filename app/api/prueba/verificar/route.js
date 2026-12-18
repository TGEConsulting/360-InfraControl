import { NextResponse } from 'next/server';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import sql from '@/lib/db';
import { COOKIE, MAX_AGE, createToken } from '@/lib/auth';
import { disponibilidad, hashCodigo, sinMigracion, CODIGO_INTENTOS } from '@/lib/prueba';
export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const err = (error, status) => NextResponse.json({ error }, { status });
const iguales = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

// Público: { alta_id, codigo } → si el código es correcto crea la empresa (en prueba) y su administrador, y deja la sesión iniciada.
export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const id = String(b.alta_id ?? ''), codigo = String(b.codigo ?? '').replace(/\s/g, '');
  if (!UUID.test(id)) return err('Registro no encontrado', 404);
  if (!/^[0-9]{6}$/.test(codigo)) return err('El código tiene 6 dígitos', 400);
  try {
    const [alta] = await sql`SELECT id, pass_hash, codigo_hash, intentos, codigo_expira > now() AS vigente
      FROM altas_prueba WHERE id = ${id} AND correo_verificado_en IS NULL`;
    if (!alta) return err('Este registro ya se activó o no existe. Inicia sesión con tu correo.', 404);
    if (!alta.codigo_hash || !alta.vigente) return err('El código venció. Pide uno nuevo.', 410);
    if (alta.intentos >= CODIGO_INTENTOS) return err('Demasiados intentos con este código. Pide uno nuevo.', 429);
    const hash = hashCodigo(alta.id, codigo);
    if (!iguales(hash, alta.codigo_hash)) {
      const [r] = await sql`UPDATE altas_prueba SET intentos = intentos + 1 WHERE id = ${id} RETURNING intentos`;
      const quedan = Math.max(0, CODIGO_INTENTOS - (r?.intentos ?? CODIGO_INTENTOS));
      return err(quedan ? `Código incorrecto. Te quedan ${quedan} intento(s).` : 'Código incorrecto. Pide un código nuevo.', 400);
    }
    const d = await disponibilidad();
    if (!d.disponible) return err('La prueba gratis no está disponible en este momento. Intenta más tarde.', 503);
    const { dias, plan_id } = d.config;

    // Todo en UNA sentencia (atómica): marca el correo como verificado y crea empresa y administrador.
    // La condición sobre el código evita que dos peticiones con el mismo código creen dos empresas.
    const empresaId = randomUUID(), usuarioId = randomUUID();
    let rows;
    try {
      rows = await sql`
        WITH alta AS (
          UPDATE altas_prueba SET correo_verificado_en = now(), pass_hash = NULL, codigo_hash = NULL, codigo_expira = NULL,
            empresa_id = ${empresaId}, usuario_id = ${usuarioId}, prueba_dias = ${dias}, prueba_vence = now() + make_interval(days => ${dias})
          WHERE id = ${id} AND correo_verificado_en IS NULL AND codigo_hash = ${hash} AND codigo_expira > now() AND intentos < ${CODIGO_INTENTOS}
          RETURNING empresa_id, usuario_id, empresa_nombre, nombre, email, prueba_vence),
        emp AS (
          INSERT INTO empresas (id, nombre, plan_id, secciones, prueba_vence)
          SELECT a.empresa_id, a.empresa_nombre, p.id, p.secciones, a.prueba_vence FROM alta a JOIN planes p ON p.id = ${plan_id}
          RETURNING id),
        usr AS (
          INSERT INTO usuarios (id, email, nombre, pass_hash, rol, empresa_id)
          SELECT a.usuario_id, a.email, a.nombre, ${alta.pass_hash}, 'admin', emp.id FROM alta a JOIN emp ON emp.id = a.empresa_id
          RETURNING id)
        SELECT usr.id FROM usr`;
    } catch (e) {
      if (e?.code === '23505') return err('Ya existe una cuenta con ese correo. Inicia sesión.', 409);
      throw e;
    }
    if (!rows.length) return err('El código ya se usó o venció. Pide uno nuevo.', 409);
    const res = NextResponse.json({ ok: true, destino: '/app' }, { status: 201 });
    res.cookies.set(COOKIE, await createToken(rows[0].id), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: MAX_AGE });
    return res;
  } catch (e) {
    if (sinMigracion(e)) return err('La prueba gratis aún no está disponible.', 503);
    throw e;
  }
}
