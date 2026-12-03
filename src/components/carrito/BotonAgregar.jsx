'use client';

import { useState } from 'react';
import { useCarrito } from './CarritoProvider';
import SelectorCantidad from './SelectorCantidad';
import styles from './BotonAgregar.module.css';

// Página de producto: cantidad + "Añadir al carrito"
export default function BotonAgregar({ slug }) {
  const { agregar } = useCarrito();
  const [cantidad, setCantidad] = useState(1);
  const [listo, setListo] = useState(false);

  const alAgregar = () => {
    agregar(slug, cantidad);
    setListo(true);
    setTimeout(() => setListo(false), 1800);
  };

  return (
    <div className={styles.fila}>
      <SelectorCantidad valor={cantidad} alCambiar={setCantidad} minimo={1} />
      <button className={`boton ${styles.boton} ${listo ? styles.listo : ''}`} onClick={alAgregar}>
        {listo ? '✓ Añadido' : 'Añadir al carrito'}
      </button>
    </div>
  );
}
