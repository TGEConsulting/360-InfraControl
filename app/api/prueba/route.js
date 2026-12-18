import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import sql from '@/lib/db';
import { hashPassword } from '@/lib/password';
import { enviarCorreo, correoCodigo } from '@/lib/correo';
import { disponibilidad, leerEmail, leerTelefono, leerTexto, ipDe, mandarCodigo, sinMigracion, ALTAS_POR_IP_HORA } from '@/lib/prueba';
export const dynamic = 'force-dynamic';

const NO_DISPONIBLE = {
  migracion: 'La prueba gratis aún no está disponible.',
  cerrada: 'Por ahora no estamos abriendo pruebas gratis. Escríbenos para conocer InfraControl 360.',
  correo: 'La prueba gratis aún no está disponible.',
};
const err = (error, status, extra) => NextResponse.json({ error, ...extra }, { status });

// Público: si se puede pedir la prueba y cuántos días dura.
export async function GET() {
  try {
    const d = await disponibilidad();
    return NextResponse.json({ disponible: d.disponible, dias: d.dias, ...(d.disponible ? { paquete: d.config.plan } : { mensaje: NO_DISPONIBLE[d.motivo] }) });
  } catch {
    return NextResponse.json({ disponible: false, dias: 14, mensaje: NO_DISPONIBLE.migracion });
  }
}

// Público: { empresa, nombre, email, telefono, password } → guarda el registro pendiente y manda un código de 6 dígitos al correo.
// La empresa y la cuenta se crean solo cuando se confirma el código (POST /api/prueba/verificar).
export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const empresa = leerTexto(b.empresa), nombre = leerTexto(b.nombre), email = leerEmail(b.email), telefono = leerTelefono(b.telefono);
  const password = String(b.password ?? '');
  if (!empresa) return err('Escribe el nombre de tu empresa', 400, { campo: 'empresa' });
  if (!nombre) return err('Escribe tu nombre', 400, { campo: 'nombre' });
  if (!email) return err('Escribe un correo válido', 400, { campo: 'email' });
  if (!telefono) return err('Escribe un teléfono de 10 dígitos (o con clave de país, por ejemplo +52)', 400, { campo: 'telefono' });
  if (password.length < 10 || password.length > 200) return err('La contraseña debe tener al menos 10 caracteres', 400, { campo: 'password' });

  const d = await disponibilidad().catch(() => ({ disponible: false, motivo: 'migracion' }));
  if (!d.disponible) return err(NO_DISPONIBLE[d.motivo], 503);

  try {
    if ((await sql`SELECT 1 FROM usuarios WHERE lower(email) = ${email}`).length) {
      return err('Ya existe una cuenta con ese correo. Inicia sesión o pide ayuda a tu administrador.', 409, { campo: 'email' });
    }
    const ip = ipDe(req);
    const pass = await hashPassword(password);
    let [alta] = await sql`SELECT id, nombre, email FROM altas_prueba WHERE email = ${email} AND correo_verificado_en IS NULL`;
    if (alta) {
      // La persona volvió a llenar el formulario: se actualizan sus datos y se manda otro código.
      [alta] = await sql`UPDATE altas_prueba SET empresa_nombre = ${empresa}, nombre = ${nombre}, telefono = ${telefono}, pass_hash = ${pass}, ip = COALESCE(${ip}, ip)
        WHERE id = ${alta.id} AND correo_verificado_en IS NULL RETURNING id, nombre, email`;
    } else {
      if (ip) {
        const [{ n }] = await sql`SELECT count(*)::int AS n FROM altas_prueba WHERE ip = ${ip} AND created_at > now() - interval '1 hour'`;
        if (n >= ALTAS_POR_IP_HORA) return err('Recibimos muchas solicitudes desde tu conexión. Intenta de nuevo en una hora.', 429);
      }
      [alta] = await sql`INSERT INTO altas_prueba (id, empresa_nombre, nombre, email, telefono, pass_hash, ip)
        VALUES (${randomUUID()}, ${empresa}, ${nombre}, ${email}, ${telefono}, ${pass}, ${ip})
        ON CONFLICT (email) WHERE correo_verificado_en IS NULL DO NOTHING RETURNING id, nombre, email`;
    }
    if (!alta) return err('Ya estamos procesando una solicitud con ese correo. Intenta de nuevo en un momento.', 409);
    const r = await mandarCodigo(alta, { enviarCorreo, correoCodigo });
    // Si el código se mandó hace poco, se responde igual con el registro: la persona puede escribir el código que ya tiene.
    if (!r.ok && r.status !== 429) return err(r.error, r.status);
    return NextResponse.json({ alta_id: alta.id, email: alta.email, aviso: r.ok ? undefined : r.error }, { status: 201 });
  } catch (e) {
    if (sinMigracion(e)) return err(NO_DISPONIBLE.migracion, 503);
    throw e;
  }
}
