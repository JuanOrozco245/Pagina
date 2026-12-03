import styles from './Logo.module.css';

// Logo Zenit: monograma Z dorado + ZENIT + JOYERÍA.
// soloMonograma: oculta el nombre y agranda la Z (se usa en la barra fija con línea).
export default function Logo({ tamano = 'normal', soloMonograma = false }) {
  return (
    <span className={`${styles.logo} ${styles[tamano]} ${soloMonograma ? styles.compacto : ''}`} aria-label="Zenit Joyería">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.monograma} src="/imagenes/marca/zenit-z.png" alt="" aria-hidden="true" width="240" height="209" />
      <span className={styles.texto} aria-hidden="true">ZENIT</span>
      <span className={styles.subtexto} aria-hidden="true">JOYERÍA</span>
    </span>
  );
}
