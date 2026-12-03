import styles from './LuzViva.module.css';

// Hace que el haz de luz del centro de la portada (entre las manos) se vea vivo.
// Usa una copia más brillante del mismo trozo de la foto: pulsa y la recorren estrías de luz que suben.
// Se posiciona en coordenadas de la imagen, así siempre queda sobre el haz.
export default function LuzViva({ imagen }) {
  const fondo = { backgroundImage: `url(${imagen})` };
  return (
    <div className={styles.haz} aria-hidden="true">
      <div className={`${styles.copia} ${styles.pulso}`} style={fondo} />
      <div className={`${styles.copia} ${styles.estrias}`} style={fondo} />
      <div className={styles.nucleo} />
    </div>
  );
}
