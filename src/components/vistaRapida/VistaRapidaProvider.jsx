'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCarrito } from '@/components/carrito/CarritoProvider';
import BotonAgregar from '@/components/carrito/BotonAgregar';
import BotonFavorito from '@/components/favoritos/BotonFavorito';
import { formatoPrecio } from '@/lib/formato';
import { avisoStock, etiquetaDe, maximoDe } from '@/lib/etiquetas';
import styles from './VistaRapida.module.css';

// Vista rápida: una ventana que aparece encima de la página (con el fondo oscurecido)
// para ver la joya y añadirla al carrito sin salir del catálogo.
const Contexto = createContext(null);

export function VistaRapidaProvider({ children }) {
  const [slug, setSlug] = useState(null);
  const ruta = usePathname();
  const { porSlug, abierto } = useCarrito();
  const producto = slug ? porSlug?.[slug] : null;

  // Se cierra sola si el cliente cambia de página o si se abre el carrito
  useEffect(() => { setSlug(null); }, [ruta]);
  useEffect(() => { if (abierto) setSlug(null); }, [abierto]);

  return (
    <Contexto.Provider value={{ abrir: setSlug }}>
      {children}
      {producto && <Ventana producto={producto} cerrar={() => setSlug(null)} />}
    </Contexto.Provider>
  );
}

export function useVistaRapida() {
  return useContext(Contexto) || { abrir: () => {} };
}

function Ventana({ producto, cerrar }) {
  const [foto, setFoto] = useState(0);
  const [visible, setVisible] = useState(false);
  const aviso = avisoStock(producto);
  const etiqueta = etiquetaDe(producto);

  useEffect(() => {
    const id = requestAnimationFrame(() => setVisible(true));
    const ancho = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (ancho) document.body.style.paddingRight = `${ancho}px`;
    const esc = (e) => e.key === 'Escape' && cerrar();
    window.addEventListener('keydown', esc);
    return () => {
      cancelAnimationFrame(id);
      document.body.style.overflow = '';
      document.body.style.paddingRight = '';
      window.removeEventListener('keydown', esc);
    };
  }, [cerrar]);

  return (
    <div className={`${styles.capa} ${visible ? styles.visible : ''}`}>
      <div className={styles.fondo} onClick={cerrar} />
      <div className={styles.ventana} role="dialog" aria-modal="true" aria-label={`Vista rápida: ${producto.nombre}`}>
        <button type="button" className={styles.cerrar} onClick={cerrar} aria-label="Cerrar vista rápida" autoFocus>×</button>

        <div className={styles.galeria}>
          <div className={styles.fotoPrincipal}>
            {producto.imagenes.map((src, i) => (
              <Image
                key={`${src}-${i}`}
                src={src}
                alt={i === 0 ? producto.nombre : ''}
                fill
                sizes="(max-width: 760px) 90vw, 440px"
                quality={92}
                className={i === foto ? styles.fotoVisible : styles.fotoOculta}
              />
            ))}
            {etiqueta && <span className={styles.etiqueta}>{etiqueta}</span>}
          </div>
          {producto.imagenes.length > 1 && (
            <div className={styles.miniaturas}>
              {producto.imagenes.map((src, i) => (
                <button key={`${src}-${i}`} type="button" onClick={() => setFoto(i)}
                  className={i === foto ? styles.miniActiva : undefined} aria-label={`Ver foto ${i + 1}`}>
                  <Image src={src} alt="" fill sizes="64px" quality={92} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className={styles.info}>
          <h2>{producto.nombre}</h2>
          <p className={styles.precio}>{formatoPrecio(producto.precio)}</p>
          {aviso && <p className={styles.aviso}><span aria-hidden="true" />{aviso}</p>}
          {producto.descripcion && <p className={styles.descripcion}>{producto.descripcion}</p>}

          {producto.agotado ? (
            <p className={styles.agotado}>Agotado por ahora</p>
          ) : (
            <BotonAgregar slug={producto.slug} maximo={maximoDe(producto)} />
          )}

          <div className={styles.pie}>
            <BotonFavorito slug={producto.slug} nombre={producto.nombre} variante="texto" />
            <Link href={`/producto/${producto.slug}`} className={styles.verMas}>Ver detalles completos →</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
