import { Suspense } from 'react';
import DetalleVenta from '@/components/admin/DetalleVenta';

export const metadata = { title: 'Venta · Panel' };

export default async function PaginaVenta({ params }) {
  const { id } = await params;
  return <Suspense><DetalleVenta key={id} id={id} /></Suspense>;
}
