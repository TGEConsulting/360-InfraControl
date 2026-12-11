// Sesión por cookie firmada (HMAC-SHA256): "uid.exp.firma". Web Crypto → funciona en Edge (middleware) y Node.
export const COOKIE = 'ic360_session';
export const MAX_AGE = 60 * 60 * 24 * 7; // 7 días
const enc = new TextEncoder();

const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function hmac(data) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) throw new Error('AUTH_SECRET no configurado');
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}

export function safeEqual(a, b) {
  const x = enc.encode(String(a)), y = enc.encode(String(b));
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] || 0) ^ (y[i] || 0);
  return d === 0;
}

export async function createToken(uid) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const body = `${uid}.${exp}`;
  return `${body}.${await hmac(body)}`;
}

// Devuelve el uid si la firma y la vigencia son válidas; si no, null (falla cerrado).
export async function verifyToken(token) {
  try {
    if (!token) return null;
    const [uid, exp, sig] = token.split('.');
    if (!uid || !exp || !sig || Number(exp) < Date.now() / 1000) return null;
    return safeEqual(sig, await hmac(`${uid}.${exp}`)) ? uid : null;
  } catch { return null; }
}
