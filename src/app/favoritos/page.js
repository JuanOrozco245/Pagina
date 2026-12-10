import { obtenerProductos } from '@/lib/datos';
import ListaFavoritos from '@/components/favoritos/ListaFavoritos';

export const metadata = {
  title: 'Mis favoritos',
  robots: { index: false },
};

export default async function Favoritos() {
  const productos = await obtenerProductos();
  return <ListaFavoritos productos={productos} />;
}
