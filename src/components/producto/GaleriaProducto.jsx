'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import styles from './GaleriaProducto.module.css';

// Galería de la ficha: foto grande con zoom al pasar el mouse, miniaturas debajo
// y deslizar con el dedo en celular.
export default function GaleriaProducto({ imagenes, nombre, etiqueta }) {
  const [actual, setActual] = useState(0);
  const [zoom, setZoom] = useState(null); // { x, y } en %, solo mientras está activo
  const inicioToque = useRef(null);
  const deslizo = useRef(false);
  const total = imagenes.length;
  const ir = (i) => { setZoom(null); setActual((i + total) % total); };

  const punto = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
  };

  // Zoom solo con clic: un clic acerca en ese punto, otro clic lo quita.
  const alClic = (e) => {
    if (deslizo.current) { deslizo.current = false; return; }
    setZoom(zoom ? null : punto(e));
  };

  // Con el zoom activo, mover el mouse recorre la foto.
  const alMover = (e) => {
    if (!zoom || e.pointerType !== 'mouse') return;
    setZoom(punto(e));
  };

  const alSoltarToque = (e) => {
    if (inicioToque.current == null || total < 2) return;
    const dx = e.changedTouches[0].clientX - inicioToque.current;
    if (Math.abs(dx) > 40) { deslizo.current = true; ir(actual + (dx < 0 ? 1 : -1)); }
    inicioToque.current = null;
  };

  return (
    <div className={styles.galeria}>
      <div
        className={`${styles.principal} ${zoom ? styles.conZoom : ''}`}
        onClick={alClic}
        onPointerMove={alMover}
        onPointerLeave={() => setZoom(null)}
        onTouchStart={(e) => { inicioToque.current = e.touches[0].clientX; }}
        onTouchEnd={alSoltarToque}
      >
        {imagenes.map((src, i) => (
          <Image
            key={`${src}-${i}`}
            src={src}
            alt={i === 0 ? nombre : `${nombre}, foto ${i + 1}`}
            fill
            sizes="(max-width: 900px) 100vw, 55vw"
            quality={92}
            priority={i === 0}
            className={i === actual ? styles.visible : styles.oculta}
            style={zoom && i === actual ? { transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
          />
        ))}
        {/* Con zoom se muestra la foto original completa (sin comprimir) para que no se vea borrosa */}
        {zoom && (
          <Image
            src={imagenes[actual]}
            alt=""
            fill
            unoptimized
            className={styles.original}
            style={{ transformOrigin: `${zoom.x}% ${zoom.y}%` }}
          />
        )}
        {etiqueta && <span className={styles.etiqueta}>{etiqueta}</span>}
        {total > 1 && (
          <>
            <button type="button" className={`${styles.flecha} ${styles.izq}`} onClick={(e) => { e.stopPropagation(); ir(actual - 1); }} aria-label="Foto anterior">‹</button>
            <button type="button" className={`${styles.flecha} ${styles.der}`} onClick={(e) => { e.stopPropagation(); ir(actual + 1); }} aria-label="Foto siguiente">›</button>
            <div className={styles.puntos} aria-hidden="true">
              {imagenes.map((_, i) => <span key={i} className={i === actual ? styles.puntoActivo : ''} />)}
            </div>
          </>
        )}
      </div>

      {total > 1 && (
        <div className={styles.miniaturas}>
          {imagenes.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              className={`${styles.miniatura} ${i === actual ? styles.activa : ''}`}
              onClick={() => { setZoom(null); setActual(i); }}
              aria-label={`Ver foto ${i + 1}`}
              aria-current={i === actual}
            >
              <Image src={src} alt="" fill sizes="96px" quality={92} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
