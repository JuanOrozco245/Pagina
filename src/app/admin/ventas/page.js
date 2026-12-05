import { Suspense } from 'react';
import HistorialVentas from '@/components/admin/HistorialVentas';

export const metadata = { title: 'Ventas · Panel' };

export default function PaginaVentas() {
  return <Suspense><HistorialVentas /></Suspense>;
}
