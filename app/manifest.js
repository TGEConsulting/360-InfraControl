export default function manifest() {
  return {
    name: 'InfraControl 360', short_name: 'InfraControl', description: 'Gestión de hallazgos, tickets y órdenes de trabajo de infraestructura',
    start_url: '/app', display: 'standalone', background_color: '#0a0d24', theme_color: '#0d2b5e',
    icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }],
  };
}
