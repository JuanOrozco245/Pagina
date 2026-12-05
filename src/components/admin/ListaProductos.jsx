'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { clienteNavegador, urlFoto } from '@/lib/supabase';
import { pesos } from './utiles';
import { useSesion } from './SesionAdmin';
import styles from './admin.module.css';

const PUBLICOS = { ella: 'Ella', el: 'Él', unisex: 'Unisex' };

export function estadoInventario(p) {
  if (p.stock <= 0) return { texto: 'Agotado', clase: styles.estadoAgotado };
  if (p.stock <= p.stock_minimo) return { texto: 'Quedan pocos', clase: styles.estadoPocos };
  return { texto: 'Disponible', clase: styles.estadoDisponible };
}

// Lista de productos con el inventario: se cambia con − y + o escribiendo la cantidad.
export default function ListaProductos() {
  const { puedeEditar } = useSesion();
  const [productos, setProductos] = useState(null);
  const [error, setError] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [guardando, setGuardando] = useState({});

  useEffect(() => {
    clienteNavegador()
      .from('productos')
      .select('id, slug, nombre, categoria_slug, publico, precio, stock, stock_minimo, visible, orden, producto_imagenes(ruta, orden), producto_costos(costo)')
      .order('orden')
      .order('nombre')
      .then(({ data, error: err }) => {
        if (err) setError('No se pudieron cargar los productos. Recarga la página.');
        else setProductos(data.map((p) => ({ ...p, costo: p.producto_costos?.costo ?? null })));
      });
  }, []);

  const filtrados = useMemo(() => {
    if (!productos) return [];
    const q = busqueda.trim().toLowerCase();
    return q ? productos.filter((p) => p.nombre.toLowerCase().includes(q)) : productos;
  }, [productos, busqueda]);

  const cambiarStock = async (id, nuevo) => {
    const valor = Math.max(0, Math.min(99999, Math.round(Number(nuevo) || 0)));
    const anterior = productos.find((p) => p.id === id)?.stock;
    if (valor === anterior) return;
    setProductos((lista) => lista.map((p) => (p.id === id ? { ...p, stock: valor } : p)));
    setGuardando((g) => ({ ...g, [id]: 'guardando' }));
    const { error: err } = await clienteNavegador().from('productos').update({ stock: valor }).eq('id', id);
    if (err) {
      setProductos((lista) => lista.map((p) => (p.id === id ? { ...p, stock: anterior } : p)));
      setGuardando((g) => ({ ...g, [id]: 'error' }));
    } else {
      setGuardando((g) => ({ ...g, [id]: 'listo' }));
      setTimeout(() => setGuardando((g) => ({ ...g, [id]: undefined })), 1500);
    }
  };

  // Precio y costo se editan directo en la lista y se guardan al salir de la casilla
  const guardarDinero = async (p, campo, texto) => {
    const limpio = String(texto).replace(/\D/g, '');
    const valor = limpio === '' ? null : Math.min(999999999, Number(limpio));
    if (valor === p[campo]) return;
    const anterior = p[campo];
    setProductos((lista) => lista.map((x) => (x.id === p.id ? { ...x, [campo]: valor } : x)));
    setGuardando((g) => ({ ...g, [p.id]: 'guardando' }));
    const sb = clienteNavegador();
    const { error: err } = campo === 'precio'
      ? await sb.from('productos').update({ precio: valor }).eq('id', p.id)
      : valor === null
        ? await sb.from('producto_costos').delete().eq('producto_id', p.id)
        : await sb.from('producto_costos').upsert({ producto_id: p.id, costo: valor, actualizado_en: new Date().toISOString() });
    if (err) {
      setProductos((lista) => lista.map((x) => (x.id === p.id ? { ...x, [campo]: anterior } : x)));
      setGuardando((g) => ({ ...g, [p.id]: 'error' }));
    } else {
      setGuardando((g) => ({ ...g, [p.id]: 'listo' }));
      setTimeout(() => setGuardando((g) => ({ ...g, [p.id]: undefined })), 1500);
    }
  };

  if (error) return <p className={styles.error}>{error}</p>;
  if (!productos) return <p className={styles.suave}>Cargando productos…</p>;

  const agotados = productos.filter((p) => p.stock <= 0).length;
  const pocos = productos.filter((p) => p.stock > 0 && p.stock <= p.stock_minimo).length;
  const unidades = productos.reduce((s, p) => s + p.stock, 0);

  return (
    <>
      <div className={styles.cabecera}>
        <div>
          <h1 className={styles.titulo}>Productos e inventario</h1>
          <p className={styles.suave}>Los cambios se guardan solos y se ven en la tienda al recargarla.</p>
        </div>
        {puedeEditar && <Link href="/admin/producto/nuevo" className={styles.botonPrincipal}>+ Agregar producto</Link>}
      </div>

      <div className={styles.metricas}>
        <div className={styles.metrica}><span>Productos</span><strong>{productos.length}</strong></div>
        <div className={styles.metrica}><span>Unidades en total</span><strong>{unidades}</strong></div>
        <div className={styles.metrica}><span>Quedan pocos</span><strong>{pocos}</strong></div>
        <div className={styles.metrica}><span>Agotados</span><strong>{agotados}</strong></div>
      </div>

      <input
        type="search"
        className={styles.buscador}
        placeholder="Buscar: alas, huella, esfera"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        aria-label="Buscar producto"
      />

      <ul className={styles.lista}>
        {filtrados.map((p) => {
          const foto = [...(p.producto_imagenes || [])].sort((a, b) => a.orden - b.orden)[0];
          const est = estadoInventario(p);
          const g = guardando[p.id];
          return (
            <li key={p.id} className={`${styles.fila} ${styles.filaProducto}`}>
              <Link href={`/admin/producto/${p.id}`} className={styles.miniatura}>
                {foto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={urlFoto(foto.ruta)} alt="" loading="lazy" />
                ) : <span>Sin foto</span>}
              </Link>
              <div className={styles.datos}>
                <Link href={`/admin/producto/${p.id}`} className={styles.nombre}>{p.nombre}</Link>
                <span className={styles.suave}>
                  {p.categoria_slug} · {PUBLICOS[p.publico]}
                  {!p.visible && <em className={styles.oculto}>Oculto en la tienda</em>}
                </span>
              </div>
              <div className={styles.dinero}>
                <label className={styles.campoDinero}>
                  <span>Precio</span>
                  {puedeEditar ? (
                    <input key={`p${p.precio}`} inputMode="numeric" defaultValue={p.precio ?? ''} placeholder="—"
                      onFocus={(e) => e.target.select()} onBlur={(e) => guardarDinero(p, 'precio', e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} aria-label={`Precio de ${p.nombre}`} />
                  ) : <strong>{p.precio != null ? pesos(p.precio) : '—'}</strong>}
                </label>
                <label className={styles.campoDinero}>
                  <span>Costo</span>
                  {puedeEditar ? (
                    <input key={`c${p.costo}`} inputMode="numeric" defaultValue={p.costo ?? ''} placeholder="—"
                      onFocus={(e) => e.target.select()} onBlur={(e) => guardarDinero(p, 'costo', e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} aria-label={`Costo de ${p.nombre}`} />
                  ) : <strong>{p.costo != null ? pesos(p.costo) : '—'}</strong>}
                </label>
                <span className={styles.margenMini}>
                  {p.precio && p.costo != null ? `Margen ${Math.round(((p.precio - p.costo) / p.precio) * 100)}%` : p.precio ? 'Falta costo' : 'Sin precio'}
                </span>
              </div>
              <div className={styles.stock}>
                {puedeEditar ? (
                  <>
                    <button type="button" aria-label={`Restar uno a ${p.nombre}`} onClick={() => cambiarStock(p.id, p.stock - 1)} disabled={p.stock <= 0}>−</button>
                    <input
                      key={p.stock}
                      type="number"
                      min="0"
                      inputMode="numeric"
                      defaultValue={p.stock}
                      aria-label={`Cantidad de ${p.nombre}`}
                      onBlur={(e) => cambiarStock(p.id, e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                    />
                    <button type="button" aria-label={`Sumar uno a ${p.nombre}`} onClick={() => cambiarStock(p.id, p.stock + 1)}>+</button>
                  </>
                ) : (
                  <strong>{p.stock}</strong>
                )}
                <span className={styles.aviso}>
                  {g === 'guardando' ? 'Guardando…' : g === 'listo' ? '✓ Guardado' : g === 'error' ? 'No se guardó' : ''}
                </span>
              </div>
              <span className={`${styles.estado} ${est.clase}`}>{est.texto}</span>
              <Link href={`/admin/producto/${p.id}`} className={styles.botonSecundario}>{puedeEditar ? 'Editar' : 'Ver'}</Link>
            </li>
          );
        })}
        {filtrados.length === 0 && <li className={styles.suave}>No hay productos con ese nombre.</li>}
      </ul>
    </>
  );
}
