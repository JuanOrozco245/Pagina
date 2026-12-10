import Link from 'next/link';
import { notFound } from 'next/navigation';
import ProductGrid from '@/components/ProductGrid';
import BotonWhatsApp from '@/components/BotonWhatsApp';
import BotonAgregar from '@/components/carrito/BotonAgregar';
import FranjaConfianza from '@/components/FranjaConfianza';
import { etiquetaDe, avisoStock, maximoDe } from '@/lib/etiquetas';
import BotonFavorito from '@/components/favoritos/BotonFavorito';
import GaleriaProducto from '@/components/producto/GaleriaProducto';
import BarraCompraMovil from '@/components/producto/BarraCompraMovil';
import sitio from '@/data/sitio.json';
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
  const aviso = avisoStock(producto);
  // La etiqueta de la foto: si ya avisamos "Quedan 2" al lado del precio, no la repetimos en la foto.
  const etiqueta = producto.etiqueta ? etiquetaDe(producto) : null;
  const precio = producto.precio != null ? formatoPrecio(producto.precio) : null;
  const ficha = sitio.fichaProducto || {};
  const maximo = maximoDe(producto);

  return (
    <>
      <section className={`contenedor ${styles.producto}`}>
        <GaleriaProducto imagenes={producto.imagenes} nombre={producto.nombre} etiqueta={etiqueta} />

        <div className={styles.info}>
          <nav className={styles.migas} aria-label="Ruta">
            <Link href="/">Inicio</Link> <span>/</span>{' '}
            <Link href="/productos">Joyería</Link>
            {cat && <> <span>/</span> <Link href={`/productos?categoria=${cat.slug}`}>{cat.nombre}</Link></>}
          </nav>
          <h1>{producto.nombre}</h1>
          <p className={styles.precio}>{formatoPrecio(producto.precio)}</p>
          {aviso && <p className={styles.aviso}><span aria-hidden="true" />{aviso}</p>}
          {producto.descripcion && <p className={styles.descripcion}>{producto.descripcion}</p>}

          {producto.agotado ? (
            <p className={styles.agotado}>Agotado por ahora · escríbenos y te avisamos cuando vuelva</p>
          ) : (
            <BotonAgregar slug={producto.slug} maximo={maximo} id="comprar-ficha" />
          )}
          <BotonWhatsApp
            claro
            texto="Preguntar por WhatsApp"
            mensaje={`Hola, me interesa ${producto.nombre}. ¿Me das más información?`}
          />

          <div className={styles.guardar}>
            <BotonFavorito slug={producto.slug} nombre={producto.nombre} variante="texto" />
          </div>

          <FranjaConfianza compacta />

          <div className={styles.plegables}>
            <details open>
              <summary>Detalles de la pieza</summary>
              <dl className={styles.detalles}>
                {(producto.caracteristicas || []).map((c) => (
                  <div key={c.nombre}><dt>{c.nombre}</dt><dd>{c.valor}</dd></div>
                ))}
                {cat && <div><dt>Categoría</dt><dd>{cat.nombre}</dd></div>}
              </dl>
            </details>
            {ficha.cuidado?.length > 0 && (
              <details>
                <summary>Cuidado de tu joya</summary>
                <ul>{ficha.cuidado.map((t) => <li key={t}>{t}</li>)}</ul>
              </details>
            )}
            {ficha.envios?.length > 0 && (
              <details>
                <summary>Envíos y entregas</summary>
                <ul>{ficha.envios.map((t) => <li key={t}>{t}</li>)}</ul>
              </details>
            )}
          </div>
        </div>
      </section>

      {!producto.agotado && (
        <BarraCompraMovil slug={producto.slug} nombre={producto.nombre} precio={precio} idObjetivo="comprar-ficha" />
      )}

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
