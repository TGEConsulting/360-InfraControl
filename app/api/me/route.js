import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
export const dynamic = 'force-dynamic';
export async function GET() {
  const s = await getSession();
  return s ? NextResponse.json(s) : NextResponse.json({ error: 'No autenticado' }, { status: 401 });
}
