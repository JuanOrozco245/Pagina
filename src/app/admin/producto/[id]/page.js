import EditorProducto from '@/components/admin/EditorProducto';

export const metadata = { title: 'Producto · Panel' };

export default async function PaginaProductoAdmin({ params }) {
  const { id } = await params;
  return <EditorProducto key={id} id={id} />;
}
