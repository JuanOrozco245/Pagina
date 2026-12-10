'use client';

import { useEffect, useState } from 'react';
import styles from './PortadaFundido.module.css';

// Fondo de la portada: varias imágenes que cambian con un fundido lento.
// Las imágenes se configuran en src/data/sitio.json → portada.imagenes
// proporcion = ancho ÷ alto de la imagen; posicion / posicionMovil = punto horizontal (%) que se mantiene centrado.
export default function PortadaFundido({ imagenes, segundos = 7 }) {
  const [actual, setActual] = useState(0);

  useEffect(() => {
    if (imagenes.length < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setActual((i) => (i + 1) % imagenes.length), segundos * 1000);
    return () => clearInterval(id);
  }, [imagenes.length, segundos]);

  return (
    <div className={styles.contenedor} aria-hidden="true">
      {imagenes.map((img, i) => (
        <div
          key={img.src}
          className={`${styles.diapositiva} ${i === actual ? styles.activa : ''}`}
          style={{
            '--prop': img.proporcion || 1.7917,
            '--x': `${img.posicion ?? 50}%`,
            '--xm': `${img.posicionMovil ?? img.posicion ?? 50}%`,
          }}
        >
          {/* En celular: copia difuminada de la misma foto que llena la pantalla detrás de la foto alejada */}
          <img src={img.src} alt="" className={styles.fondoMovil} fetchPriority="low" />
          {/* La escena toma la proporción de cada imagen (ancho ÷ alto) */}
          <div className={styles.escena}>
            <img src={img.src} alt="" className={styles.imagen} fetchPriority={i === 0 ? 'high' : 'low'} />
          </div>
        </div>
      ))}
    </div>
  );
}
