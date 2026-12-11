import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { hashPassword, hashToken } from '@/lib/password';
import { ROLES } from '@/lib/plans';
export const dynamic = 'force-dynamic';

const find = (token) => sql`
  SELECT i.id, i.email, i.rol, e.nombre AS empresa FROM invitaciones i LEFT JOIN empresas e ON e.id = i.empresa_id
  WHERE i.token_hash = ${hashToken(token)} AND i.usada_en IS NULL AND i.expira > now()`;

export async function GET(_req, { params }) {
  const [inv] = await find(params.token);
  if (!inv) return NextResponse.json({ error: 'La invitación no existe, ya se usó o expiró' }, { status: 404 });
  return NextResponse.json({ email: inv.email, rol: ROLES[inv.rol], empresa: inv.empresa });
}

// Crea la cuenta. La invitación se consume y el usuario se inserta en UNA sola sentencia (atómica).
export async function POST(req, { params }) {
  const b = await req.json().catch(() => ({}));
  const nombre = String(b.nombre ?? '').trim(), password = String(b.password ?? '');
  if (nombre.length < 2) return NextResponse.json({ error: 'Escribe tu nombre' }, { status: 400 });
  if (password.length < 10) return NextResponse.json({ error: 'La contraseña debe tener al menos 10 caracteres' }, { status: 400 });
  const [inv] = await find(params.token);
  if (!inv) return NextResponse.json({ error: 'La invitación no existe, ya se usó o expiró' }, { status: 404 });
  const email = String(inv.email || b.email || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ error: 'Correo inválido' }, { status: 400 });
  const hash = await hashPassword(password);
  try {
    const rows = await sql`
      WITH used AS (UPDATE invitaciones SET usada_en = now() WHERE token_hash = ${hashToken(params.token)} AND usada_en IS NULL AND expira > now() RETURNING rol, empresa_id)
      INSERT INTO usuarios (email, nombre, pass_hash, rol, empresa_id) SELECT ${email}, ${nombre}, ${hash}, rol, empresa_id FROM used RETURNING id`;
    if (!rows.length) return NextResponse.json({ error: 'La invitación ya se usó o expiró' }, { status: 409 });
  } catch (e) {
    if (e?.code === '23505') return NextResponse.json({ error: 'Ya existe una cuenta con ese correo' }, { status: 409 });
    throw e;
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
