'use client';

import { usePathname } from 'next/navigation';

// La página de inicio es solo la portada a pantalla completa: sin pie de página ni scroll.
export default function PieCondicional({ children }) {
  return usePathname() === '/' ? null : children;
}
