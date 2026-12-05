import Cargando from '../loading';

// Página para ver la pantalla de carga con calma. No aparece en el menú ni en Google.
export const metadata = { title: 'Vista de carga', robots: { index: false, follow: false } };

export default function VistaCarga() {
  return <Cargando />;
}
