import Catalogo from '@/components/catalogo/Catalogo';
import { categorias, obtenerProductos } from '@/lib/datos';
import todosLosEstilos from '@/data/estilos.json';

export const metadata = { title: 'Catálogo', description: 'Todas las joyas Zenit.' };

export default async function Productos({ searchParams }) {
  // Solo se muestran los estilos que tienen al menos un producto.
  const productos = await obtenerProductos();
  const estilos = todosLosEstilos.filter((e) => productos.some((x) => x.estilo === e.slug));
  const p = await searchParams;
  const inicial = {
    publico: p.para === 'ella' || p.para === 'el' ? p.para : 'todos',
    categoria: typeof p.categoria === 'string' && categorias.some((c) => c.slug === p.categoria) ? p.categoria : 'todos',
    estilos: typeof p.estilo === 'string' ? p.estilo.split(',').filter((s) => estilos.some((e) => e.slug === s)) : [],
    orden: typeof p.orden === 'string' ? p.orden : 'destacados',
  };
  return <Catalogo key={JSON.stringify(inicial)} productos={productos} categorias={categorias} estilos={estilos} inicial={inicial} />;
}
