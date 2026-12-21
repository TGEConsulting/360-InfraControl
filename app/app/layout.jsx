import App from '@/components/App';

// La app vive en el layout para que no se vuelva a montar al cambiar de pantalla:
// cada pantalla tiene su propia dirección (/app/plan, /app/hallazgo/<folio>…) y App lee la ruta.
export default function AppLayout() {
  return <App />;
}
