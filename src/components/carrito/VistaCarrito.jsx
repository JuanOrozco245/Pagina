'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useCarrito } from './CarritoProvider';
import SelectorCantidad from './SelectorCantidad';
import FinalizarCompra from './FinalizarCompra';
import { useCuenta } from '../cuenta/CuentaProvider';
import { formatoPrecio } from '@/lib/formato';
import styles from './VistaCarrito.module.css';

// Página completa del carrito. Los precios y la pasarela de pagos se conectan en la siguiente etapa.
export default function VistaCarrito() {
  const { lineas, cantidadTotal, subtotal, cargado, cambiarCantidad, quitar, vaciar } = useCarrito();
  const { abrirCuenta } = useCuenta();
  const [pedido, setPedido] = useState(null);

  if (!cargado) return <section className={`contenedor ${styles.pagina}`} />;

  if (pedido) {
    return (
      <section className={`contenedor ${styles.pagina} ${styles.vacio}`} role="status">
        <span className={styles.check} aria-hidden="true">✓</span>
        <h1>¡Gracias, {pedido.nombre}!</h1>
        <p>Recibimos tu pedido <strong>#{pedido.numero}</strong> por <strong>{formatoPrecio(pedido.total)}</strong>.<br />Apartamos tus piezas y te escribiremos por WhatsApp para coordinar el pago y el envío.</p>
        <div className={styles.botonesExito}>
          <button type="button" className="boton" onClick={() => abrirCuenta('cuenta')}>Ver mis pedidos</button>
          <Link href="/productos" className="boton boton--claro">Seguir comprando</Link>
        </div>
      </section>
    );
  }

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
          {lineas.map(({ slug, cantidad, producto, maximo, agotado, excede }) => (
            <li key={slug}>
              <Link href={`/producto/${slug}`} className={styles.miniatura}>
                <Image src={producto.imagenes[0]} alt={producto.nombre} fill sizes="120px" />
              </Link>
              <div className={styles.detalle}>
                <Link href={`/producto/${slug}`} className={styles.nombre}>{producto.nombre}</Link>
                <span className={styles.precio}>{formatoPrecio(producto.precio)}</span>
                    {agotado ? <span className={styles.alerta}>Se agotó · quítalo para continuar</span>
                      : excede ? <span className={styles.alerta}>Solo {producto.stock === 1 ? 'queda 1 unidad' : `quedan ${producto.stock} unidades`}</span>
                      : cantidad >= maximo && maximo > 0 && producto.stock != null && producto.stock <= 10 ? <span className={styles.nota2}>Llevas todas las unidades disponibles</span> : null}
                <div className={styles.acciones}>
                  <SelectorCantidad valor={cantidad} alCambiar={(n) => cambiarCantidad(slug, n)} maximo={Math.max(1, maximo)} pequeno />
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
          <div className={styles.fila}><span>Envío</span><span>Se coordina contigo</span></div>
          <FinalizarCompra alTerminar={(d) => { setPedido(d); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
          <Link href="/productos" className="enlace-subrayado">Seguir comprando</Link>
        </aside>
      </div>
    </section>
  );
}
