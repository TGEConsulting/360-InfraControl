import { Inter } from 'next/font/google';
import './tge-ui/tokens.css';
import './industry.css';
import './globals.css';
import './screens.css';
import './tge-brand.css';

export const metadata = { title: 'InfraControl 360', description: 'Gestión de hallazgos, tickets y órdenes de trabajo' };

// Letra Inter de TGE UI, servida por next/font desde el propio sitio (sin @import a Google, sin salto de letra).
const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' });

// Fija el tema antes de pintar: preferencia guardada o, si no hay, la del sistema.
const THEME_SCRIPT = "(function(){try{var t=localStorage.getItem('ic360-theme');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t}catch(e){}})()";

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={inter.variable} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /></head>
      <body>{children}</body>
    </html>
  );
}
