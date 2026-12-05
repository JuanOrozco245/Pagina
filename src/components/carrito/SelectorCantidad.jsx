'use client';

import styles from './SelectorCantidad.module.css';

export default function SelectorCantidad({ valor, alCambiar, minimo = 0, maximo = 10, pequeno = false }) {
  return (
    <div className={`${styles.selector} ${pequeno ? styles.pequeno : ''}`}>
      <button type="button" onClick={() => alCambiar(Math.max(minimo, valor - 1))} aria-label="Quitar uno">−</button>
      <span aria-live="polite">{valor}</span>
      <button type="button" onClick={() => alCambiar(Math.min(maximo, valor + 1))} aria-label="Agregar uno" disabled={valor >= maximo}>+</button>
    </div>
  );
}
