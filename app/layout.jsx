import './industry.css';
import './globals.css';

export const metadata = { title: 'InfraControl 360', description: 'Gestión de hallazgos, tickets y órdenes de trabajo' };

// Fija el tema antes de pintar: preferencia guardada o, si no hay, la del sistema.
const THEME_SCRIPT = "(function(){try{var t=localStorage.getItem('ic360-theme');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t}catch(e){}})()";

export default function RootLayout({ children }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /></head>
      <body>{children}</body>
    </html>
  );
}
