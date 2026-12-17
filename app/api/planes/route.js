import { NextResponse } from 'next/server';
import sql from '@/lib/db';
import { planDeFila } from '@/lib/plans';
export const dynamic = 'force-dynamic';

// Público: paquetes con sus secciones y precios por escrito (vacío = "Precio por definir").
export async function GET() {
  const rows = await sql`SELECT * FROM planes ORDER BY orden`;
  return NextResponse.json(rows.map((p) => { const { id, nombre, secciones, precio_mensual, precio_anual, nota } = planDeFila(p); return { id, nombre, secciones, precio_mensual, precio_anual, nota }; }));
}
