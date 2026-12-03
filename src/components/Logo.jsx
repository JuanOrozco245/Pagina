import styles from './Logo.module.css';

// Logo Zenit: diamante + ZENIT + JOYERÍA.
export default function Logo({ tamano = 'normal' }) {
  return (
    <span className={`${styles.logo} ${styles[tamano]}`} aria-label="Zenit Joyería">
      <svg className={styles.diamante} viewBox="0 0 32 28" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="1" strokeLinejoin="round">
          <path d="M9 2.5h14l6.5 7.5L16 26 2.5 10z" />
          <path d="M2.5 10h27" />
          <path d="M9 2.5l3.5 7.5L16 26l3.5-16L23 2.5" />
          <path d="M12.5 10L16 2.5l3.5 7.5" />
        </g>
      </svg>
      <span className={styles.texto} aria-hidden="true">ZENIT</span>
      <span className={styles.subtexto} aria-hidden="true">JOYERÍA</span>
    </span>
  );
}
