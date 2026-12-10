import Image from 'next/image';
import Link from 'next/link';
import { formatoPrecio } from '@/lib/formato';
import AgregarRapido from './carrito/AgregarRapido';
import BotonFavorito from './favoritos/BotonFavorito';
import BotonVistaRapida from './vistaRapida/BotonVistaRapida';
import { etiquetaDe } from '@/lib/etiquetas';
import styles from './ProductCard.module.css';

export default function ProductCard({ producto, prioridad = false }) {
  const segunda = producto.imagenes[1];
  const etiqueta = etiquetaDe(producto);
  return (
    <article className={`tarjeta-producto ${styles.tarjeta}`}>
      <div className={`${styles.imagen} ${segunda ? styles.conSegunda : ''}`}>
        <Link href={`/producto/${producto.slug}`} className={styles.enlaceImagen} aria-label={producto.nombre}>
          <Image
            className={styles.principal}
            src={producto.imagenes[0]}
            alt={producto.nombre}
            fill
            sizes="(max-width: 760px) 50vw, (max-width: 1000px) 33vw, 25vw"
            quality={92}
            priority={prioridad}
          />
          {segunda && (
            <Image className={styles.segunda} src={segunda} alt="" fill sizes="(max-width: 760px) 50vw, (max-width: 1000px) 33vw, 25vw" quality={92} />
          )}
        </Link>
        {etiqueta && <span className={styles.etiqueta}>{etiqueta}</span>}
        <BotonFavorito slug={producto.slug} nombre={producto.nombre} />
        <BotonVistaRapida slug={producto.slug} nombre={producto.nombre} mitad={!producto.agotado} />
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
