import './industry.css';
import './globals.css';

export const metadata = { title: 'InfraControl 360', description: 'Gestión de hallazgos, tickets y órdenes de trabajo' };

export default function RootLayout({ children }) {
  return (<html lang="es"><body>{children}</body></html>);
}
