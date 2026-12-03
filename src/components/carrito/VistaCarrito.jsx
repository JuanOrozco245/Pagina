'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useCarrito } from './CarritoProvider';
import SelectorCantidad from './SelectorCantidad';
import { formatoPrecio } from '@/lib/formato';
import styles from './VistaCarrito.module.css';

// Página completa del carrito. Los precios y la pasarela de pagos se conectan en la siguiente etapa.
export default function VistaCarrito() {
  const { lineas, cantidadTotal, subtotal, cargado, cambiarCantidad, quitar, vaciar } = useCarrito();

  if (!cargado) return <section className={`contenedor ${styles.pagina}`} />;

  if (lineas.length === 0) {
    return (
      <section className={`contenedor ${styles.pagina} ${styles.vacio}`}>
        <h1>Tu carrito</h1>
        <p>Todavía no has añadido piezas.</p>
        <Link href="/productos" className="boton">Ver productos</Link>
      </section>
    );
  }

  return (
    <section className={`contenedor ${styles.pagina}`}>
      <div className={styles.encabezado}>
        <h1>Tu carrito <span>({cantidadTotal})</span></h1>
        <button className={styles.vaciar} onClick={vaciar}>Vaciar carrito</button>
      </div>

      <div className={styles.grid}>
        <ul className={styles.lista}>
          {lineas.map(({ slug, cantidad, producto }) => (
            <li key={slug}>
              <Link href={`/producto/${slug}`} className={styles.miniatura}>
                <Image src={producto.imagenes[0]} alt={producto.nombre} fill sizes="120px" />
              </Link>
              <div className={styles.detalle}>
                <Link href={`/producto/${slug}`} className={styles.nombre}>{producto.nombre}</Link>
                <span className={styles.precio}>{formatoPrecio(producto.precio)}</span>
                <div className={styles.acciones}>
                  <SelectorCantidad valor={cantidad} alCambiar={(n) => cambiarCantidad(slug, n)} pequeno />
                  <button className={styles.quitar} onClick={() => quitar(slug)}>Quitar</button>
                </div>
              </div>
              <span className={styles.total}>
                {producto.precio == null ? '—' : formatoPrecio(producto.precio * cantidad)}
              </span>
            </li>
          ))}
        </ul>

        <aside className={styles.resumen}>
          <h2>Resumen</h2>
          <div className={styles.fila}><span>Piezas</span><span>{cantidadTotal}</span></div>
          <div className={styles.fila}><span>Subtotal</span><span>{subtotal == null ? 'Por confirmar' : formatoPrecio(subtotal)}</span></div>
          <div className={styles.fila}><span>Envío</span><span>Se calcula al pagar</span></div>
          <button className={`boton ${styles.pagar}`} disabled title="Pasarela de pagos pendiente">
            Finalizar compra
          </button>
          <p className={styles.nota}>Los pagos en línea estarán disponibles muy pronto.</p>
          <Link href="/productos" className="enlace-subrayado">Seguir comprando</Link>
        </aside>
      </div>
    </section>
  );
}
