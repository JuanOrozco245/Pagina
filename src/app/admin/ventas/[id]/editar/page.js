import EditorVenta from '@/components/admin/EditorVenta';

export const metadata = { title: 'Editar venta · Panel' };

export default async function PaginaEditarVenta({ params }) {
  const { id } = await params;
  return <EditorVenta key={id} id={id} />;
}
