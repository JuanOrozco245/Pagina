'use client';

import Link from 'next/link';
import ProductCard from '@/components/ProductCard';
import { useFavoritos } from './FavoritosProvider';
import { useCarrito } from '@/components/carrito/CarritoProvider';
import styles from './ListaFavoritos.module.css';

// Página "Mis favoritos": las joyas guardadas con el corazón.
export default function ListaFavoritos({ productos }) {
  const { lista, cargado } = useFavoritos();
  const { agregar } = useCarrito();
  const porSlug = Object.fromEntries(productos.map((p) => [p.slug, p]));
  const guardados = lista.map((s) => porSlug[s]).filter(Boolean);
  const disponibles = guardados.filter((p) => !p.agotado);

  return (
    <section className={`contenedor ${styles.pagina}`}>
      <div className={styles.cabecera}>
        <h1>Mis favoritos {cargado && guardados.length > 0 && <span>· {guardados.length} {guardados.length === 1 ? 'joya' : 'joyas'}</span>}</h1>
        {disponibles.length > 1 && (
          <button type="button" className="boton" onClick={() => disponibles.forEach((p) => agregar(p.slug, 1))}>
            Añadir todo al carrito
          </button>
        )}
      </div>

      {!cargado ? null : guardados.length === 0 ? (
        <div className={styles.vacio}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 20.3s-7.6-4.6-9.2-9.4C1.7 7.6 3.9 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.3 0 5.5 3.1 4.4 6.4-1.6 4.8-9.2 9.4-9.2 9.4z" />
          </svg>
          <h2>Guarda aquí las joyas que te enamoran</h2>
          <p>Toca el corazón de cualquier pieza y la encontrarás en esta página cuando vuelvas.</p>
          <Link href="/productos" className="boton">Ver joyería</Link>
        </div>
      ) : (
        <div className={styles.grid}>
          {guardados.map((p) => <ProductCard key={p.slug} producto={p} />)}
        </div>
      )}
    </section>
  );
}
