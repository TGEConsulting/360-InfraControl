import { NextResponse } from 'next/server';
import sql, { toClient } from '@/lib/db';
import { requireEmpresa, SIN_SECCION } from '@/lib/session';
import { REGLAS, proyectar } from '@/lib/plans';
export const dynamic = 'force-dynamic';

const PRIOS = ['Alta', 'Media', 'Baja'];
const ESTATUS = ['Abierto', 'En proceso', 'Pendiente verificación', 'Cerrado'];
const deny = (m) => NextResponse.json({ error: m }, { status: 403 });

// PATCH parcial. Cada campo exige el permiso de su rol (el servidor decide, no el cliente).
export async function PATCH(req, { params }) {
  const { s, res } = await requireEmpresa(null, 'verHallazgos');
  if (res) return res;
  const p = s.perms, b = await req.json().catch(() => ({}));
  // El checklist es de la Orden de Trabajo: sin esa sección el servidor lo rechaza aunque el rol pueda editar.
  if (b.checklist && !REGLAS.checklist(s.empresa.secciones)) return NextResponse.json({ error: SIN_SECCION }, { status: 403 });
  if (b.prio && !PRIOS.includes(b.prio)) return NextResponse.json({ error: 'prio inválida' }, { status: 400 });
  if (b.estatus && !ESTATUS.includes(b.estatus)) return NextResponse.json({ error: 'estatus inválido' }, { status: 400 });
  if ((b.prio || b.checklist) && !p.editar) return deny('Tu rol no puede editar prioridad ni checklist');
  if (b.estatus && !p.estatus) return deny('Tu rol no puede cambiar el estatus');
  if (b.validacion && !p.validar) return deny('Solo Inocuidad puede validar');
  if (b.comments && !p.comentar) return deny('Tu rol no puede comentar');
  const rows = await sql`UPDATE hallazgos SET
    prio = COALESCE(${b.prio ?? null}, prio),
    estatus = COALESCE(${b.estatus ?? null}, estatus),
    checklist = COALESCE(${b.checklist ? JSON.stringify(b.checklist) : null}::jsonb, checklist),
    comments = COALESCE(${b.comments ? JSON.stringify(b.comments) : null}::jsonb, comments),
    validacion = COALESCE(${b.validacion ? JSON.stringify(b.validacion) : null}::jsonb, validacion)
    WHERE id = ${params.id} AND empresa_id = ${s.empresa.id} RETURNING *`;
  if (!rows.length) return NextResponse.json({ error: 'no encontrado' }, { status: 404 });
  return NextResponse.json(proyectar(toClient(rows[0]), s.empresa.secciones));
}
