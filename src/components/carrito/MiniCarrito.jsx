'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useCarrito } from './CarritoProvider';
import { formatoPrecio } from '@/lib/formato';
import SelectorCantidad from './SelectorCantidad';
import styles from './MiniCarrito.module.css';

// Panel lateral que se abre al añadir un producto o al tocar el carrito.
export default function MiniCarrito() {
  const { lineas, cantidadTotal, subtotal, abierto, cerrar, cambiarCantidad, quitar, ultimoAgregado } = useCarrito();
  const ruta = usePathname();

  useEffect(() => { cerrar(); }, [ruta]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!abierto) return;
    const alPresionar = (e) => e.key === 'Escape' && cerrar();
    window.addEventListener('keydown', alPresionar);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', alPresionar);
      document.body.style.overflow = '';
    };
  }, [abierto, cerrar]);

  return (
    <div className={`${styles.capa} ${abierto ? styles.abierta : ''}`} aria-hidden={!abierto}>
      <div className={styles.fondo} onClick={cerrar} />
      <aside className={styles.panel} role="dialog" aria-label="Carrito" aria-modal="true">
        <header className={styles.cabecera}>
          <h2>Tu carrito <span>({cantidadTotal})</span></h2>
          <button onClick={cerrar} className={styles.cerrar} aria-label="Cerrar carrito" tabIndex={abierto ? 0 : -1}>×</button>
        </header>

        {lineas.length === 0 ? (
          <div className={styles.vacio}>
            <p>Tu carrito está vacío.</p>
            <Link href="/productos" className="boton" tabIndex={abierto ? 0 : -1}>Ver productos</Link>
          </div>
        ) : (
          <>
            <ul className={styles.lista}>
              {lineas.map(({ slug, cantidad, producto, maximo, agotado, excede }) => (
                <li key={slug} className={ultimoAgregado?.slug === slug ? styles.nuevo : undefined}>
                  <Link href={`/producto/${slug}`} className={styles.miniatura} tabIndex={abierto ? 0 : -1}>
                    <Image src={producto.imagenes[0]} alt={producto.nombre} fill sizes="80px" />
                  </Link>
                  <div className={styles.detalle}>
                    <Link href={`/producto/${slug}`} className={styles.nombre} tabIndex={abierto ? 0 : -1}>{producto.nombre}</Link>
                    <span className={styles.precio}>{formatoPrecio(producto.precio)}</span>
                    {agotado ? <span className={styles.alerta}>Se agotó · quítalo para continuar</span>
                      : excede ? <span className={styles.alerta}>Solo {producto.stock === 1 ? 'queda 1 unidad' : `quedan ${producto.stock} unidades`}</span>
                      : cantidad >= maximo && maximo > 0 && producto.stock != null && producto.stock <= 10 ? <span className={styles.nota2}>Llevas todas las unidades disponibles</span> : null}
                    <div className={styles.acciones}>
                      <SelectorCantidad valor={cantidad} alCambiar={(n) => cambiarCantidad(slug, n)} maximo={Math.max(1, maximo)} pequeno />
                      <button className={styles.quitar} onClick={() => quitar(slug)} tabIndex={abierto ? 0 : -1}>Quitar</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <footer className={styles.pie}>
              <div className={styles.subtotal}>
                <span>Subtotal</span>
                <strong>{subtotal == null ? 'Por confirmar' : formatoPrecio(subtotal)}</strong>
              </div>
              <Link href="/carrito" className="boton" tabIndex={abierto ? 0 : -1}>Finalizar compra</Link>
              <button className="boton boton--claro" onClick={cerrar} tabIndex={abierto ? 0 : -1}>Seguir comprando</button>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}
