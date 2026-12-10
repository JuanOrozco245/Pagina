'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import ProductCard from '@/components/ProductCard';
import FranjaConfianza from '@/components/FranjaConfianza';
import FiltroPrecio from './FiltroPrecio';
import { formatoPrecio } from '@/lib/formato';
import styles from './Catalogo.module.css';

const PUBLICOS = [
  { valor: 'todos', nombre: 'Todo' },
  { valor: 'ella', nombre: 'Ella' },
  { valor: 'el', nombre: 'Él' },
];

const ORDENES = [
  { valor: 'destacados', nombre: 'Destacados' },
  { valor: 'nombre-asc', nombre: 'Nombre: A–Z' },
  { valor: 'nombre-desc', nombre: 'Nombre: Z–A' },
  { valor: 'precio-asc', nombre: 'Precio: menor a mayor' },
  { valor: 'precio-desc', nombre: 'Precio: mayor a menor' },
];

// Catálogo con filtros. Arriba se ve la barra de filtros; al bajar, la barra
// se convierte en un botón flotante a un lado que abre un panel con los mismos filtros.
// Los filtros quedan en la dirección web (?categoria=topos&estilo=corazones) para poder compartirlos.
export default function Catalogo({ productos, categorias, estilos, inicial }) {
  const [publico, setPublico] = useState(inicial.publico || 'todos');
  const [categoria, setCategoria] = useState(inicial.categoria || 'todos');
  const [estilosActivos, setEstilosActivos] = useState(inicial.estilos || []);
  const [orden, setOrden] = useState(inicial.orden || 'destacados');
  const [barraVisible, setBarraVisible] = useState(true);
  const [panelAbierto, setPanelAbierto] = useState(false);
  const [menuEstilo, setMenuEstilo] = useState(false);
  const [precio, setPrecio] = useState(inicial.precio || null); // { desde, hasta } o null
  const [menuPrecio, setMenuPrecio] = useState(false);
  const barra = useRef(null);
  const menuRef = useRef(null);
  const menuPrecioRef = useRef(null);

  // Precio más bajo y más alto del catálogo (redondeados a $10.000) para la barra de precio
  const limites = useMemo(() => {
    const ps = productos.map((p) => p.precio).filter((v) => typeof v === 'number');
    if (!ps.length) return null;
    return { min: Math.floor(Math.min(...ps) / 10000) * 10000, max: Math.ceil(Math.max(...ps) / 10000) * 10000 };
  }, [productos]);

  // ¿La barra de filtros sigue en pantalla? Si no, aparece el botón lateral.
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => setBarraVisible(e.isIntersecting), {
      rootMargin: '-90px 0px 0px 0px',
    });
    if (barra.current) obs.observe(barra.current);
    return () => obs.disconnect();
  }, []);

  // Guarda los filtros en la dirección web sin recargar
  useEffect(() => {
    const p = new URLSearchParams();
    if (publico !== 'todos') p.set('para', publico);
    if (categoria !== 'todos') p.set('categoria', categoria);
    if (estilosActivos.length) p.set('estilo', estilosActivos.join(','));
    if (orden !== 'destacados') p.set('orden', orden);
    if (precio) p.set('precio', `${precio.desde}-${precio.hasta}`);
    const q = p.toString();
    window.history.replaceState(null, '', q ? `?${q}` : window.location.pathname);
  }, [publico, categoria, estilosActivos, orden, precio]);

  useEffect(() => {
    if (!menuPrecio) return;
    const fuera = (e) => menuPrecioRef.current && !menuPrecioRef.current.contains(e.target) && setMenuPrecio(false);
    document.addEventListener('mousedown', fuera);
    return () => document.removeEventListener('mousedown', fuera);
  }, [menuPrecio]);

  useEffect(() => {
    if (!menuEstilo) return;
    const fuera = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenuEstilo(false);
    document.addEventListener('mousedown', fuera);
    return () => document.removeEventListener('mousedown', fuera);
  }, [menuEstilo]);

  useEffect(() => {
    if (!panelAbierto) return;
    document.body.style.overflow = 'hidden';
    const esc = (e) => e.key === 'Escape' && setPanelAbierto(false);
    window.addEventListener('keydown', esc);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', esc); };
  }, [panelAbierto]);

  const enPublico = useMemo(
    () => (publico === 'todos' ? productos : productos.filter((p) => p.publico === publico || p.publico === 'unisex')),
    [productos, publico],
  );
  const enCategoria = useMemo(
    () => (categoria === 'todos' ? enPublico : enPublico.filter((p) => p.categoria === categoria)),
    [enPublico, categoria],
  );

  const enEstilo = useMemo(
    () => (estilosActivos.length ? enCategoria.filter((p) => estilosActivos.includes(p.estilo)) : enCategoria),
    [enCategoria, estilosActivos],
  );
  const dentro = (p, d, h) => typeof p.precio === 'number' && (d == null || p.precio >= d) && (h == null || p.precio <= h);
  const contarPrecio = (d, h) => enEstilo.filter((p) => dentro(p, d, h)).length;

  const resultado = useMemo(() => {
    let lista = precio ? enEstilo.filter((p) => dentro(p, precio.desde, precio.hasta)) : enEstilo;
    lista = [...lista];
    const valorPrecio = (p, alto) => (p.precio == null ? (alto ? -1 : Infinity) : p.precio);
    if (orden === 'nombre-asc') lista.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    if (orden === 'nombre-desc') lista.sort((a, b) => b.nombre.localeCompare(a.nombre, 'es'));
    if (orden === 'precio-asc') lista.sort((a, b) => valorPrecio(a, false) - valorPrecio(b, false));
    if (orden === 'precio-desc') lista.sort((a, b) => valorPrecio(b, true) - valorPrecio(a, true));
    if (orden === 'destacados') lista.sort((a, b) => Number(!!b.destacado) - Number(!!a.destacado));
    return lista;
  }, [enEstilo, precio, orden]);

  const conteoEstilo = (slug) => enCategoria.filter((p) => p.estilo === slug).length;
  const conteoCategoria = (slug) => (slug === 'todos' ? enPublico.length : enPublico.filter((p) => p.categoria === slug).length);
  const conteoPublico = (v) => (v === 'todos' ? productos.length : productos.filter((p) => p.publico === v || p.publico === 'unisex').length);
  const filtrosActivos = (publico !== 'todos' ? 1 : 0) + (categoria !== 'todos' ? 1 : 0) + estilosActivos.length + (precio ? 1 : 0);
  const textoPrecio = precio ? (precio.desde === precio.hasta ? formatoPrecio(precio.desde) : `${formatoPrecio(precio.desde)} – ${formatoPrecio(precio.hasta)}`) : null;
  const alternarEstilo = (slug) =>
    setEstilosActivos((a) => (a.includes(slug) ? a.filter((s) => s !== slug) : [...a, slug]));
  const limpiar = () => { setPublico('todos'); setCategoria('todos'); setEstilosActivos([]); setOrden('destacados'); setPrecio(null); };
  const elegirPublico = (v) => { setPublico(v); setEstilosActivos([]); };
  const nombreCat = categorias.find((c) => c.slug === categoria)?.nombre;
  const nombrePublico = publico === 'ella' ? 'Para ella' : publico === 'el' ? 'Para él' : null;
  const nombreCategoria = nombrePublico
    ? (nombreCat ? `${nombrePublico} · ${nombreCat}` : nombrePublico)
    : (nombreCat || 'Joyería');

  // Solo se muestran las categorías que tienen joyas (nada de "Pulseras 0")
  const listaCategorias = [{ slug: 'todos', nombre: 'Todas' }, ...categorias.filter((c) => productos.some((p) => p.categoria === c.slug) || c.slug === categoria)];

  return (
    <section className={styles.catalogo}>
      <div className="contenedor">
        {/* Encabezado compacto: lo protagonista son los productos */}
        <div className={styles.encabezado}>
          <nav className={styles.migas} aria-label="Ruta">
            <Link href="/">Inicio</Link> <span>/</span> Catálogo
          </nav>
          <div className={styles.tituloBanda}>
            <h1>{nombreCategoria} <span>· {resultado.length} {resultado.length === 1 ? 'pieza' : 'piezas'}</span></h1>
            <p className={styles.frase}>Oro de 18 kilates para acompañar tus momentos</p>
          </div>
        </div>

        {/* Barra de filtros */}
        <div ref={barra} className={styles.barra}>
          <div className={styles.filtrosIzq}>
          <div className={styles.publicos} role="tablist" aria-label="Para quién">
            {PUBLICOS.map((o) => (
              <button
                key={o.valor}
                role="tab"
                aria-selected={publico === o.valor}
                className={publico === o.valor ? styles.publicoActivo : undefined}
                onClick={() => elegirPublico(o.valor)}
              >
                {o.nombre}
              </button>
            ))}
          </div>
          <span className={styles.separador} aria-hidden="true" />
          <div className={styles.categorias} role="group" aria-label="Categorías">
            {listaCategorias.map((c) => (
              <button
                key={c.slug}
                aria-pressed={categoria === c.slug}
                className={categoria === c.slug ? styles.activa : undefined}
                onClick={() => { setCategoria(c.slug); setEstilosActivos([]); }}
              >
                {c.nombre}
              </button>
            ))}
          </div>
          </div>

          <div className={styles.controles}>
            {limites && (
              <div className={styles.desplegable} ref={menuPrecioRef}>
                <button className={`${styles.disparador} ${precio ? styles.disparadorActivo : ''}`} onClick={() => setMenuPrecio((v) => !v)} aria-expanded={menuPrecio}>
                  Precio{precio ? ' (1)' : ''} <span aria-hidden="true">▾</span>
                </button>
                {menuPrecio && (
                  <div className={`${styles.menu} ${styles.menuPrecio}`}>
                    <FiltroPrecio limites={limites} valor={precio} alCambiar={setPrecio} contar={contarPrecio} />
                  </div>
                )}
              </div>
            )}
            <div className={styles.desplegable} ref={menuRef}>
              <button className={styles.disparador} onClick={() => setMenuEstilo((v) => !v)} aria-expanded={menuEstilo}>
                Estilo{estilosActivos.length ? ` (${estilosActivos.length})` : ''} <span aria-hidden="true">▾</span>
              </button>
              {menuEstilo && (
                <div className={styles.menu}>
                  {estilos.map((e) => (
                    <label key={e.slug} className={conteoEstilo(e.slug) === 0 ? styles.sinResultados : undefined}>
                      <input
                        type="checkbox"
                        checked={estilosActivos.includes(e.slug)}
                        onChange={() => alternarEstilo(e.slug)}
                        disabled={conteoEstilo(e.slug) === 0}
                      />
                      {e.nombre} <small>{conteoEstilo(e.slug)}</small>
                    </label>
                  ))}
                </div>
              )}
            </div>
            <label className={styles.ordenar}>
              <span className="sr-only">Ordenar por</span>
              <select value={orden} onChange={(e) => setOrden(e.target.value)}>
                {ORDENES.map((o) => <option key={o.valor} value={o.valor}>{o.nombre}</option>)}
              </select>
            </label>
            <button className={styles.botonFiltrosMovil} onClick={() => setPanelAbierto(true)}>
              Filtros{filtrosActivos ? ` (${filtrosActivos})` : ''}
            </button>
          </div>
        </div>

        {/* Filtros activos como etiquetas */}
        {(estilosActivos.length > 0 || precio) && (
          <div className={styles.etiquetas}>
            {precio && (
              <button onClick={() => setPrecio(null)}>{textoPrecio} <span aria-hidden="true">×</span></button>
            )}
            {estilosActivos.map((s) => (
              <button key={s} onClick={() => alternarEstilo(s)}>
                {estilos.find((e) => e.slug === s)?.nombre} <span aria-hidden="true">×</span>
              </button>
            ))}
            <button className={styles.limpiar} onClick={limpiar}>Limpiar todo</button>
          </div>
        )}

        {/* Productos */}
        {resultado.length > 0 ? (
          <div className={styles.grid}>
            {resultado.map((p, i) => <ProductCard key={p.slug} producto={p} prioridad={i < 3} />)}
          </div>
        ) : (
          <div className={styles.vacio}>
            <p className="antetitulo">Próximamente</p>
            <h2>Estamos preparando esta colección</h2>
            <button className="boton boton--claro" onClick={limpiar}>Ver todos los productos</button>
          </div>
        )}

        <FranjaConfianza />
      </div>

      {/* Botón lateral: aparece cuando la barra sale de la pantalla */}
      <button
        className={`${styles.lateral} ${!barraVisible && !panelAbierto ? styles.lateralVisible : ''}`}
        onClick={() => setPanelAbierto(true)}
        aria-label="Abrir filtros"
        tabIndex={barraVisible ? -1 : 0}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
        <span>Filtros</span>
        {filtrosActivos > 0 && <b>{filtrosActivos}</b>}
      </button>

      {/* Panel lateral de filtros */}
      <div className={`${styles.capa} ${panelAbierto ? styles.capaAbierta : ''}`} aria-hidden={!panelAbierto}>
        <div className={styles.capaFondo} onClick={() => setPanelAbierto(false)} />
        <aside className={styles.panel} role="dialog" aria-label="Filtros" aria-modal="true">
          <header>
            <h2>Filtros</h2>
            <button onClick={() => setPanelAbierto(false)} aria-label="Cerrar filtros" className={styles.cerrar}>×</button>
          </header>
          <div className={styles.panelCuerpo}>
            <fieldset>
              <legend>Para</legend>
              {PUBLICOS.map((o) => (
                <label key={o.valor} className={styles.opcion}>
                  <input type="radio" name="para" checked={publico === o.valor} onChange={() => elegirPublico(o.valor)} />
                  {o.nombre} <small>{conteoPublico(o.valor)}</small>
                </label>
              ))}
            </fieldset>
            <fieldset>
              <legend>Categoría</legend>
              {listaCategorias.map((c) => (
                <label key={c.slug} className={styles.opcion}>
                  <input type="radio" name="cat" checked={categoria === c.slug} onChange={() => { setCategoria(c.slug); setEstilosActivos([]); }} />
                  {c.nombre} <small>{conteoCategoria(c.slug)}</small>
                </label>
              ))}
            </fieldset>
            <fieldset>
              <legend>Estilo</legend>
              {estilos.map((e) => (
                <label key={e.slug} className={`${styles.opcion} ${conteoEstilo(e.slug) === 0 ? styles.sinResultados : ''}`}>
                  <input type="checkbox" checked={estilosActivos.includes(e.slug)} onChange={() => alternarEstilo(e.slug)} disabled={conteoEstilo(e.slug) === 0} />
                  {e.nombre} <small>{conteoEstilo(e.slug)}</small>
                </label>
              ))}
            </fieldset>
            {limites && (
              <fieldset>
                <legend>Precio</legend>
                <FiltroPrecio limites={limites} valor={precio} alCambiar={setPrecio} contar={contarPrecio} />
              </fieldset>
            )}
            <fieldset>
              <legend>Ordenar por</legend>
              {ORDENES.map((o) => (
                <label key={o.valor} className={styles.opcion}>
                  <input type="radio" name="orden" checked={orden === o.valor} onChange={() => setOrden(o.valor)} />
                  {o.nombre}
                </label>
              ))}
            </fieldset>
          </div>
          <footer>
            <button className="boton boton--claro" onClick={limpiar}>Limpiar</button>
            <button className="boton" onClick={() => setPanelAbierto(false)}>Ver {resultado.length} {resultado.length === 1 ? 'pieza' : 'piezas'}</button>
          </footer>
        </aside>
      </div>
    </section>
  );
}
