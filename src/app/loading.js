import styles from './cargando.module.css';

// Pantalla de carga "oro líquido": la Z empieza vacía y se llena de oro de abajo hacia arriba,
// como metal fundido en un molde. Next.js la muestra sola mientras una página tarda en cargar.
export default function Cargando() {
  return (
    <div className={styles.cargando} role="status" aria-live="polite">
      <div className={styles.molde}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.vacia} src="/imagenes/marca/zenit-z.png" alt="" width="240" height="209" />
        <div className={styles.metal}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.llena} src="/imagenes/marca/zenit-z.png" alt="" width="240" height="209" />
        </div>
      </div>
      <span className={styles.oculto}>Cargando…</span>
    </div>
  );
}
