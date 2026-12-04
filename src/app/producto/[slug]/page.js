import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ProductGrid from '@/components/ProductGrid';
import BotonWhatsApp from '@/components/BotonWhatsApp';
import BotonAgregar from '@/components/carrito/BotonAgregar';
import {
  obtenerProductos, buscarCategoria, relacionados, formatoPrecio,
} from '@/lib/datos';
import styles from './producto.module.css';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = (await obtenerProductos()).find((x) => x.slug === slug);
  return p ? { title: p.nombre, description: p.descripcion } : {};
}

export default async function Producto({ params }) {
  const { slug } = await params;
  const lista = await obtenerProductos();
  const producto = lista.find((x) => x.slug === slug);
  if (!producto) notFound();
  const cat = buscarCategoria(producto.categoria);
  const otros = relacionados(producto, lista, 4);

  return (
    <>
      <section className={`contenedor ${styles.producto}`}>
        <div className={styles.galeria}>
          {producto.imagenes.map((src, i) => (
            <div key={`${src}-${i}`} className={styles.imagen}>
              <Image src={src} alt={producto.nombre} fill sizes="(max-width: 900px) 100vw, 55vw" priority={i === 0} />
            </div>
          ))}
        </div>

        <div className={styles.info}>
          <nav className={styles.migas} aria-label="Ruta">
            <Link href="/">Inicio</Link> <span>/</span>{' '}
            {cat && <Link href={`/productos?categoria=${cat.slug}`}>{cat.nombre}</Link>}
          </nav>
          <h1>{producto.nombre}</h1>
          <p className={styles.precio}>{formatoPrecio(producto.precio)}</p>
          {producto.descripcion && <p className={styles.descripcion}>{producto.descripcion}</p>}

          {producto.agotado ? (
            <p className={styles.agotado}>Agotado por ahora · escríbenos y te avisamos cuando vuelva</p>
          ) : (
            <BotonAgregar slug={producto.slug} />
          )}
          <BotonWhatsApp claro mensaje={`Hola, me interesan los ${producto.nombre}. ¿Están disponibles?`} />

          <dl className={styles.detalles}>
            {(producto.caracteristicas || []).map((c) => (
              <div key={c.nombre}><dt>{c.nombre}</dt><dd>{c.valor}</dd></div>
            ))}
            {cat && <div><dt>Categoría</dt><dd>{cat.nombre}</dd></div>}
          </dl>
        </div>
      </section>

      {otros.length > 0 && (
        <section className={`seccion ${styles.relacionados}`}>
          <div className="contenedor">
            <div className="seccion__cabecera">
              <div>
                <p className="antetitulo">También te puede gustar</p>
                <h2>Más {cat?.nombre.toLowerCase()}</h2>
              </div>
            </div>
            <ProductGrid productos={otros} />
          </div>
        </section>
      )}
    </>
  );
}
