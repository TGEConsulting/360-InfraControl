import sql from '@/lib/db';
import { newToken, hashToken } from '@/lib/password';

// Crea una invitación (válida 7 días). El token solo se devuelve aquí: en la base queda su hash.
export async function createInvitation({ origin, email, rol, empresaId, creadaPor }) {
  const token = newToken();
  const mail = email ? String(email).trim().toLowerCase() : null;
  if (mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) throw Object.assign(new Error('Correo inválido'), { status: 400 });
  await sql`INSERT INTO invitaciones (token_hash, email, rol, empresa_id, expira, creada_por)
    VALUES (${hashToken(token)}, ${mail}, ${rol}, ${empresaId}, now() + interval '7 days', ${creadaPor})`;
  return `${origin}/invitacion/${token}`;
}
