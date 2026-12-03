import { redirect } from 'next/navigation';

// Las colecciones ahora viven dentro del catálogo con filtros.
export default async function Coleccion({ params }) {
  const { categoria } = await params;
  redirect(`/productos?categoria=${encodeURIComponent(categoria)}`);
}
