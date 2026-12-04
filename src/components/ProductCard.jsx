import Image from 'next/image';
import Link from 'next/link';
import { formatoPrecio } from '@/lib/formato';
import AgregarRapido from './carrito/AgregarRapido';
import styles from './ProductCard.module.css';

export default function ProductCard({ producto, prioridad = false }) {
  return (
    <article className={`tarjeta-producto ${styles.tarjeta}`}>
      <div className={styles.imagen}>
        <Link href={`/producto/${producto.slug}`} className={styles.enlaceImagen} aria-label={producto.nombre}>
          <Image
            src={producto.imagenes[0]}
            alt={producto.nombre}
            fill
            sizes="(max-width: 600px) 50vw, (max-width: 1000px) 33vw, 25vw"
            priority={prioridad}
          />
        </Link>
        {producto.agotado ? (
          <span className={styles.agotado}>Agotado</span>
        ) : (
          <AgregarRapido slug={producto.slug} nombre={producto.nombre} />
        )}
      </div>
      <Link href={`/producto/${producto.slug}`} className={styles.info}>
        <h3>{producto.nombre}</h3>
        <p className={styles.precio}>{formatoPrecio(producto.precio)}</p>
      </Link>
    </article>
  );
}
