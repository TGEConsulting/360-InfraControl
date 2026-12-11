import { scrypt, randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
const scryptP = promisify(scrypt);

export async function hashPassword(pw) {
  const salt = randomBytes(16);
  const h = await scryptP(pw, salt, 64);
  return `s1$${salt.toString('base64')}$${h.toString('base64')}`;
}
export async function verifyPassword(pw, stored) {
  try {
    const [v, s, h] = String(stored).split('$');
    if (v !== 's1') return false;
    const expected = Buffer.from(h, 'base64');
    const got = await scryptP(pw, Buffer.from(s, 'base64'), expected.length);
    return timingSafeEqual(got, expected);
  } catch { return false; }
}
// Hash de relleno para que el tiempo de respuesta no revele si el correo existe.
export const DUMMY_HASH = 's1$AAAAAAAAAAAAAAAAAAAAAA==$' + Buffer.alloc(64).toString('base64');
export const newToken = () => randomBytes(32).toString('base64url');
export const hashToken = (t) => createHash('sha256').update(String(t)).digest('hex');
