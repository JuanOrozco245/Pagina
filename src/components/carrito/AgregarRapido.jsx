'use client';

import { useState } from 'react';
import { useCarrito } from './CarritoProvider';
import styles from './AgregarRapido.module.css';

// Botón sobre la foto de cada tarjeta del catálogo para añadir sin entrar al producto
export default function AgregarRapido({ slug, nombre }) {
  const { agregar } = useCarrito();
  const [listo, setListo] = useState(false);
  return (
    <button
      type="button"
      className={`${styles.boton} ${listo ? styles.listo : ''}`}
      aria-label={`Añadir ${nombre} al carrito`}
      onClick={() => {
        agregar(slug, 1);
        setListo(true);
        setTimeout(() => setListo(false), 1600);
      }}
    >
      <span className={styles.texto}>{listo ? '✓ Añadido' : 'Añadir'}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.icono}>
        <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </button>
  );
}
