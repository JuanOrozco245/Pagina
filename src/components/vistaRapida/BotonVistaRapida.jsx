'use client';

import { useVistaRapida } from './VistaRapidaProvider';
import styles from './BotonVistaRapida.module.css';

// Botón sobre la foto de la tarjeta. En computador sale al pasar el mouse; en celular es un ojito.
export default function BotonVistaRapida({ slug, nombre, mitad = false }) {
  const { abrir } = useVistaRapida();
  return (
    <button
      type="button"
      className={`${styles.boton} ${mitad ? styles.mitad : ''}`}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); abrir(slug); }}
      aria-label={`Vista rápida de ${nombre}`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
      <span>Vista rápida</span>
    </button>
  );
}
