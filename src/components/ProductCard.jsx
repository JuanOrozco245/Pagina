import Image from 'next/image';
import Link from 'next/link';
import { formatoPrecio } from '@/lib/formato';
import AgregarRapido from './carrito/AgregarRapido';
import styles from './ProductCard.module.css';

const ETIQUETAS = { nuevo: 'Nuevo', mas_vendido: 'Más vendido', edicion_limitada: 'Edición limitada', favorito: 'Favorito' };

// Etiqueta de la tarjeta: la que elijas en el panel, o "Últimas unidades" automática cuando quedan 1 o 2.
function etiquetaDe(p) {
  if (p.agotado) return null;
  if (p.etiqueta && ETIQUETAS[p.etiqueta]) return ETIQUETAS[p.etiqueta];
  if (typeof p.stock === 'number' && p.stock > 0 && p.stock <= 2) return p.stock === 1 ? 'Última unidad' : 'Últimas 2';
  return null;
}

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
            priority={prioridad}
          />
          {segunda && (
            <Image className={styles.segunda} src={segunda} alt="" fill sizes="(max-width: 760px) 50vw, (max-width: 1000px) 33vw, 25vw" />
          )}
        </Link>
        {etiqueta && <span className={styles.etiqueta}>{etiqueta}</span>}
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
