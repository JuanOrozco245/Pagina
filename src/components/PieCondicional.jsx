'use client';

import { usePathname } from 'next/navigation';

// La página de inicio es solo la portada a pantalla completa: sin pie de página ni scroll.
// El panel /admin tampoco lleva el pie de la tienda.
export default function PieCondicional({ children }) {
  const ruta = usePathname();
  return ruta === '/' || ruta.startsWith('/admin') ? null : children;
}
