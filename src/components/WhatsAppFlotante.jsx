'use client';

import { usePathname } from 'next/navigation';
import sitio from '@/data/sitio.json';
import { useCarrito } from '@/components/carrito/CarritoProvider';
import styles from './WhatsAppFlotante.module.css';

// Botón redondo de WhatsApp, abajo a la derecha, en toda la tienda (no en el panel).
// En la ficha de una joya, el mensaje ya lleva el nombre de esa joya.
export default function WhatsAppFlotante() {
  const ruta = usePathname() || '/';
  const { porSlug } = useCarrito();
  if (!sitio.whatsapp || ruta.startsWith('/admin')) return null;

  const slug = ruta.startsWith('/producto/') ? decodeURIComponent(ruta.split('/')[2] || '') : null;
  const producto = slug ? porSlug?.[slug] : null;
  const mensaje = producto
    ? `Hola, me interesa ${producto.nombre}. ¿Me das más información?`
    : 'Hola, quiero información sobre las joyas Zenit.';
  const enlace = `https://wa.me/${sitio.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(mensaje)}`;

  return (
    <a
      className={`${styles.boton} ${producto ? styles.enFicha : ''}`}
      href={enlace}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escríbenos por WhatsApp"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
        <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.98L2 22l5.17-1.5A9.93 9.93 0 1 0 12.04 2zm0 18.1c-1.5 0-2.97-.4-4.25-1.17l-.3-.18-3.07.89.9-3-.2-.31a8.1 8.1 0 1 1 6.92 3.77zm4.45-6.07c-.24-.12-1.44-.71-1.66-.79-.22-.08-.39-.12-.55.12-.16.24-.63.79-.77.95-.14.16-.28.18-.53.06-.24-.12-1.03-.38-1.96-1.21-.72-.65-1.21-1.44-1.35-1.69-.14-.24-.02-.37.11-.49.11-.11.24-.28.36-.43.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.65.3-.22.24-.85.83-.85 2.03 0 1.2.87 2.35.99 2.51.12.16 1.71 2.61 4.14 3.66.58.25 1.03.4 1.38.51.58.18 1.11.16 1.53.1.47-.07 1.44-.59 1.64-1.16.2-.57.2-1.06.14-1.16-.06-.1-.22-.16-.46-.28z" />
      </svg>
    </a>
  );
}
