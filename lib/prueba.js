// Prueba gratis con alta propia. Solo servidor.
import { createHmac, randomInt } from 'node:crypto';
import sql from '@/lib/db';
import { correoConfigurado } from '@/lib/correo';

export const DIAS_DEFECTO = 14;
export const CODIGO_MINUTOS = 15;
export const CODIGO_INTENTOS = 5;       // intentos para escribir un código antes de pedir otro
export const CODIGO_REENVIO_SEG = 60;   // espera mínima entre dos códigos al mismo correo
export const CODIGOS_MAX = 5;           // códigos por registro pendiente
export const ALTAS_POR_IP_HORA = 5;     // registros nuevos desde una misma IP en una hora

// "42P01" = la tabla no existe; "42703" = la columna no existe. Pasa mientras la migración no se aplica.
export const sinMigracion = (e) => e?.code === '42P01' || e?.code === '42703';

// Ajustes que edita el superadmin. Si la migración no está aplicada devuelve null.
export async function leerConfig() {
  try {
    const [c] = await sql`SELECT c.dias, c.plan_id, c.alta_abierta, c.actualizado_en, p.nombre AS plan
      FROM config_prueba c JOIN planes p ON p.id = c.plan_id WHERE c.id`;
    return c || { dias: DIAS_DEFECTO, plan_id: null, alta_abierta: false, plan: null };
  } catch (e) {
    if (sinMigracion(e)) return null;
    throw e;
  }
}

// Si alguien puede darse de alta ahora y, si no, por qué.
export async function disponibilidad() {
  const c = await leerConfig();
  if (!c) return { disponible: false, motivo: 'migracion', dias: DIAS_DEFECTO };
  if (!c.alta_abierta || !c.plan_id) return { disponible: false, motivo: 'cerrada', dias: c.dias };
  if (!correoConfigurado()) return { disponible: false, motivo: 'correo', dias: c.dias };
  return { disponible: true, dias: c.dias, config: c };
}

export const leerEmail = (v) => {
  const e = String(v ?? '').trim().toLowerCase();
  return e.length <= 200 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) ? e : null;
};

// Teléfono obligatorio. Se guarda como +<dígitos>; con 10 dígitos se asume México (+52).
export function leerTelefono(v) {
  const s = String(v ?? '').trim();
  if (!/^\+?[0-9\s().-]{10,24}$/.test(s)) return null;
  let d = s.replace(/\D/g, '');
  if (!s.startsWith('+') && d.length === 10) d = '52' + d;
  return d.length >= 10 && d.length <= 15 ? '+' + d : null;
}

export const leerTexto = (v, max = 120) => {
  const t = String(v ?? '').replace(/\s+/g, ' ').trim();
  return t.length >= 2 && t.length <= max ? t : null;
};

export const nuevoCodigo = () => String(randomInt(0, 1_000_000)).padStart(6, '0');
// El código se guarda como HMAC con AUTH_SECRET, ligado al registro: aunque alguien lea la base no lo recupera.
export function hashCodigo(altaId, codigo) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) throw new Error('AUTH_SECRET no configurado');
  return createHmac('sha256', secret).update(`${altaId}:${codigo}`).digest('hex');
}

export function ipDe(req) {
  const f = req.headers.get('x-forwarded-for');
  return (f ? f.split(',')[0] : req.headers.get('x-real-ip') || '').trim().slice(0, 64) || null;
}

// Acceso de la empresa según su prueba gratis y su suscripción de Stripe.
// - Suscripción vigente (activa, en prueba de Stripe o con pago pendiente mientras Stripe reintenta el cobro): entra.
// - Prueba gratis vencida sin suscripción vigente: solo entra a Suscripción (motivo "prueba").
// - Suscripción terminada (cancelada, sin pagar tras los reintentos o en pausa): solo entra a Suscripción (motivo "suscripcion"),
//   aunque la empresa no venga de la prueba gratis. Si el superadmin le da días de prueba a futuro, vuelve a entrar mientras duren.
// - Sin prueba y sin suscripción de Stripe (empresas que da de alta el superadmin): entra; no se bloquea.
// En todos los casos los datos se conservan.
export const SUSCRIPCION_VIGENTE = ['active', 'trialing', 'past_due'];
export const SUSCRIPCION_TERMINADA = ['canceled', 'unpaid', 'paused'];
export function estadoPrueba(pruebaVence, suscripcionEstado) {
  const pagando = SUSCRIPCION_VIGENTE.includes(suscripcionEstado);
  const terminada = SUSCRIPCION_TERMINADA.includes(suscripcionEstado);
  const vence = pruebaVence ? new Date(pruebaVence) : null;
  if (!vence && !terminada) return null;
  const ms = vence ? vence.getTime() - Date.now() : 0;
  const enPrueba = Boolean(vence) && ms > 0;
  const vencida = !pagando && !enPrueba;
  return {
    vence: vence ? vence.toISOString() : null,
    dias_restantes: Math.max(0, Math.ceil(ms / 86_400_000)),
    vencida,
    motivo: vencida ? (terminada ? 'suscripcion' : 'prueba') : null,
    pagando,
  };
}

// Genera un código nuevo para un registro pendiente y lo manda por correo.
// La condición en la base evita mandar códigos seguidos (espera mínima) o demasiados (tope cada 24 h).
// Devuelve { ok } o { status, error }.
export async function mandarCodigo(alta, { enviarCorreo, correoCodigo }) {
  const codigo = nuevoCodigo();
  const rows = await sql`UPDATE altas_prueba SET
      codigo_hash = ${hashCodigo(alta.id, codigo)},
      codigo_expira = now() + make_interval(mins => ${CODIGO_MINUTOS}),
      codigo_enviado_en = now(),
      intentos = 0,
      codigos_enviados = CASE WHEN codigo_enviado_en IS NULL OR codigo_enviado_en < now() - interval '24 hours' THEN 1 ELSE codigos_enviados + 1 END
    WHERE id = ${alta.id} AND correo_verificado_en IS NULL
      AND (codigo_enviado_en IS NULL OR codigo_enviado_en < now() - make_interval(secs => ${CODIGO_REENVIO_SEG}))
      AND (codigos_enviados < ${CODIGOS_MAX} OR codigo_enviado_en < now() - interval '24 hours')
    RETURNING id`;
  if (!rows.length) return { status: 429, error: 'Ya te mandamos un código hace poco. Revisa tu correo (también la carpeta de no deseados) o espera un minuto para pedir otro.' };
  const m = correoCodigo({ nombre: alta.nombre, codigo, minutos: CODIGO_MINUTOS });
  try {
    await enviarCorreo({ para: alta.email, asunto: m.asunto, texto: m.texto, html: m.html });
  } catch (e) {
    // Si el correo no salió, se libera la espera para que la persona pueda reintentar de inmediato.
    await sql`UPDATE altas_prueba SET codigo_enviado_en = NULL, codigo_hash = NULL WHERE id = ${alta.id} AND correo_verificado_en IS NULL`;
    return { status: e.status || 502, error: e.message };
  }
  return { ok: true };
}
