'use client';

import { useState } from 'react';
import { useFavoritos } from './FavoritosProvider';
import styles from './BotonFavorito.module.css';

// Corazón para guardar una joya.
// variante "tarjeta": círculo sobre la foto · variante "texto": corazón + "Guardar"
export default function BotonFavorito({ slug, nombre, variante = 'tarjeta' }) {
  const { es, alternar, cargado } = useFavoritos();
  const [latido, setLatido] = useState(0);
  const activo = cargado && es(slug);

  const alClic = (e) => {
    e.preventDefault();
    e.stopPropagation();
    alternar(slug);
    if (!activo) setLatido((n) => n + 1);
  };

  return (
    <button
      type="button"
      className={`${styles[variante]} ${activo ? styles.activo : ''}`}
      onClick={alClic}
      aria-pressed={activo}
      aria-label={activo ? `Quitar ${nombre} de favoritos` : `Guardar ${nombre} en favoritos`}
    >
      <svg key={latido} viewBox="0 0 24 24" aria-hidden="true" className={latido ? styles.latido : undefined}>
        <path d="M12 20.3s-7.6-4.6-9.2-9.4C1.7 7.6 3.9 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.3 0 5.5 3.1 4.4 6.4-1.6 4.8-9.2 9.4-9.2 9.4z" />
      </svg>
      {variante === 'texto' && <span>{activo ? 'Guardado en favoritos' : 'Guardar en favoritos'}</span>}
    </button>
  );
}
