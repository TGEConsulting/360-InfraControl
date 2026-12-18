import Landing from '@/components/Landing';
import sql from '@/lib/db';
import { planDeFila } from '@/lib/plans';
import { disponibilidad } from '@/lib/prueba';

export const metadata = {
  title: 'InfraControl 360 — Tu infraestructura, bajo control',
  description: 'Gestión de hallazgos de infraestructura, tickets y órdenes de trabajo para plantas de alimentos.',
};
// La página se regenera cada minuto para mostrar los precios que edite el superadmin.
export const revalidate = 60;

async function cargarPlanes() {
  try {
    const rows = await sql`SELECT * FROM planes ORDER BY orden`;
    return rows.map(planDeFila).map(({ id, nombre, secciones, precio_mensual, precio_anual, nota }) => ({ id, nombre, secciones, precio_mensual, precio_anual, nota }));
  } catch {
    return []; // Sin base disponible la portada se muestra sin la sección de paquetes.
  }
}

// Los botones de prueba gratis solo aparecen si la alta propia está abierta y el envío de correo configurado.
async function cargarPrueba() {
  try { const d = await disponibilidad(); return d.disponible ? { dias: d.dias } : null; } catch { return null; }
}

export default async function Home() {
  const [planes, prueba] = await Promise.all([cargarPlanes(), cargarPrueba()]);
  return <Landing planes={planes} prueba={prueba} />;
}
