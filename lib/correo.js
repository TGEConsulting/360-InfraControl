// Envío de correo. Solo servidor.
// La app no tenía envío de correo: las invitaciones son enlaces que se copian a mano.
// Para la verificación de la prueba gratis se usa Resend por su API HTTP (sin dependencias nuevas).
// Variables: RESEND_API_KEY y CORREO_REMITENTE (por ejemplo "InfraControl 360 <no-responder@tudominio.mx>").
// Sin ellas, la alta propia se muestra como "no disponible" y no se crea ninguna cuenta sin verificar.
// Solo fuera de producción: CORREO_SOLO_CONSOLA=si escribe el correo en la consola del servidor (para probar en local).

const consola = () => process.env.CORREO_SOLO_CONSOLA === 'si' && process.env.NODE_ENV !== 'production';

export function correoConfigurado() {
  return Boolean(process.env.RESEND_API_KEY && process.env.CORREO_REMITENTE) || consola();
}

export async function enviarCorreo({ para, asunto, texto, html }) {
  if (!process.env.RESEND_API_KEY || !process.env.CORREO_REMITENTE) {
    if (consola()) { console.info('[correo de prueba]', { para, asunto, texto }); return { id: 'consola' }; }
    throw Object.assign(new Error('El envío de correo no está configurado'), { status: 503 });
  }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.CORREO_REMITENTE, to: [para], subject: asunto, text: texto, html }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) {
    // No se devuelve el detalle del proveedor al navegador; queda en los registros del servidor.
    console.error('[correo] el proveedor rechazó el envío', r.status, await r.text().catch(() => ''));
    throw Object.assign(new Error('No se pudo enviar el correo. Intenta de nuevo en unos minutos.'), { status: 502 });
  }
  return r.json().catch(() => ({}));
}

const escapar = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Correo con el código de verificación de la prueba gratis.
export function correoCodigo({ nombre, codigo, minutos }) {
  const texto = `Hola ${nombre}:\n\nTu código para activar la prueba gratis de InfraControl 360 es ${codigo}.\nVence en ${minutos} minutos.\n\nSi no pediste esta prueba, ignora este correo.\n\nTGE Consulting`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#1b2333;line-height:1.5">
  <p>Hola ${escapar(nombre)}:</p>
  <p>Tu código para activar la prueba gratis de <b>InfraControl 360</b> es:</p>
  <p style="font-size:28px;font-weight:700;letter-spacing:6px;color:#003A71;margin:12px 0">${codigo}</p>
  <p>Vence en ${minutos} minutos.</p>
  <p style="color:#5b6472;font-size:13px">Si no pediste esta prueba, ignora este correo.</p>
  <p style="color:#0A9643;font-size:13px">TGE Consulting · Calidad • Inocuidad • Mejora Continua</p></div>`;
  return { asunto: `${codigo} es tu código de InfraControl 360`, texto, html };
}
