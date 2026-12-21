import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { enviarCorreo, correoCodigo } from '@/lib/correo';
import { mandarCodigo, sinMigracion } from '@/lib/prueba';
export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// Público: { alta_id } → manda otro código al correo del registro pendiente.
export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const id = String(b.alta_id ?? '');
  if (!UUID.test(id)) return NextResponse.json({ error: 'Registro no encontrado' }, { status: 404 });
  try {
    const [alta] = await sql`SELECT id, nombre, email FROM altas_prueba WHERE id = ${id} AND correo_verificado_en IS NULL`;
    if (!alta) return NextResponse.json({ error: 'Este registro ya se activó o no existe. Inicia sesión o vuelve a llenar el formulario.' }, { status: 404 });
    const r = await mandarCodigo(alta, { enviarCorreo, correoCodigo });
    return r.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r.error }, { status: r.status });
  } catch (e) {
    if (sinMigracion(e)) return NextResponse.json({ error: 'La prueba gratis aún no está disponible.' }, { status: 503 });
    throw e;
  }
}
