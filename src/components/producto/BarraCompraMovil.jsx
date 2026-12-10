'use client';

import { useEffect, useState } from 'react';
import { useCarrito } from '@/components/carrito/CarritoProvider';
import styles from './BarraCompraMovil.module.css';

// Solo en celular: cuando el botón "Añadir al carrito" sale de la pantalla,
// aparece esta barra fija abajo con el precio y el botón.
export default function BarraCompraMovil({ slug, nombre, precio, idObjetivo }) {
  const { agregar } = useCarrito();
  const [visible, setVisible] = useState(false);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    const objetivo = document.getElementById(idObjetivo);
    if (!objetivo) return;
    const obs = new IntersectionObserver(([e]) => setVisible(!e.isIntersecting), { threshold: 0 });
    obs.observe(objetivo);
    return () => obs.disconnect();
  }, [idObjetivo]);

  useEffect(() => {
    document.body.classList.toggle('con-barra-compra', visible);
    return () => document.body.classList.remove('con-barra-compra');
  }, [visible]);

  const alAgregar = () => {
    agregar(slug, 1);
    setListo(true);
    setTimeout(() => setListo(false), 1800);
  };

  return (
    <div className={`${styles.barra} ${visible ? styles.visible : ''}`} aria-hidden={!visible}>
      <div className={styles.texto}>
        <span>{nombre}</span>
        {precio && <strong>{precio}</strong>}
      </div>
      <button type="button" className={`boton ${listo ? styles.listo : ''}`} onClick={alAgregar} tabIndex={visible ? 0 : -1}>
        {listo ? '✓ Añadido' : 'Añadir'}
      </button>
    </div>
  );
}
