'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CARPETA_FOTOS, clienteNavegador, urlFoto } from '@/lib/supabase';
import { useSesion } from './SesionAdmin';
import styles from './admin.module.css';

const VACIO = {
  nombre: '',
  slug: '',
  descripcion: '',
  categoria_slug: 'topos',
  publico: 'unisex',
  estilo_slug: '',
  precio: '',
  costo: '',
  stock: 0,
  stock_minimo: 2,
  destacado: false,
  etiqueta: '',
  visible: true,
  caracteristicas: [
    { nombre: 'Material', valor: 'Oro de 18 kilates' },
    { nombre: 'Peso', valor: '' },
  ],
};

// "Topos Corazón Calado" → "topos-corazon-calado" (la dirección del producto en la tienda)
export function aSlug(texto) {
  return texto
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

// Prepara la foto en el navegador antes de subirla (máx. 2400 px, WebP de alta calidad): nítida y sin llenar el espacio.
async function prepararFoto(archivo) {
  try {
    const bmp = await createImageBitmap(archivo);
    const escala = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.round(bmp.width * escala);
    lienzo.height = Math.round(bmp.height * escala);
    const ctx = lienzo.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bmp, 0, 0, lienzo.width, lienzo.height);
    const blob = await new Promise((ok) => lienzo.toBlob(ok, 'image/webp', 0.95));
    if (blob) return { blob, tipo: 'image/webp', ext: 'webp' };
  } catch {}
  const ext = (archivo.name.split('.').pop() || 'jpg').toLowerCase();
  return { blob: archivo, tipo: archivo.type || 'image/jpeg', ext };
}

export default function EditorProducto({ id }) {
  const esNuevo = id === 'nuevo';
  const router = useRouter();
  const { puedeEditar, esAdmin } = useSesion();
  const [form, setForm] = useState(esNuevo ? VACIO : null);
  const [slugTocado, setSlugTocado] = useState(!esNuevo);
  const [fotos, setFotos] = useState([]); // guardadas: { id, ruta, orden }
  const [pendientes, setPendientes] = useState([]); // por subir: { archivo, vista }
  const [opciones, setOpciones] = useState({ categorias: [], estilos: [] });
  const [mensaje, setMensaje] = useState(null); // { tipo: 'ok' | 'error', texto }
  const [guardando, setGuardando] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const entradaFotos = useRef(null);
  const sb = clienteNavegador();
  const soloLectura = !puedeEditar;

  useEffect(() => {
    Promise.all([
      sb.from('categorias').select('slug, nombre').order('orden'),
      sb.from('estilos').select('slug, nombre').order('orden'),
    ]).then(([c, e]) => setOpciones({ categorias: c.data || [], estilos: e.data || [] }));

    if (!esNuevo) {
      sb.from('productos').select('*, producto_imagenes(id, ruta, orden), producto_costos(costo)').eq('id', id).maybeSingle().then(({ data, error }) => {
        if (error || !data) { setMensaje({ tipo: 'error', texto: 'No se encontró este producto.' }); return; }
        const { producto_imagenes: imgs, producto_costos: costos, ...p } = data;
        setForm({
          ...p,
          descripcion: p.descripcion || '',
          estilo_slug: p.estilo_slug || '',
          etiqueta: p.etiqueta || '',
          precio: p.precio ?? '',
          costo: costos?.costo ?? '',
          caracteristicas: Array.isArray(p.caracteristicas) ? p.caracteristicas : [],
        });
        setFotos([...(imgs || [])].sort((a, b) => a.orden - b.orden));
      });
    }
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => pendientes.forEach((p) => URL.revokeObjectURL(p.vista)), []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!form) return mensaje ? <p className={styles.error}>{mensaje.texto}</p> : <p className={styles.suave}>Cargando…</p>;

  const cambiar = (campo, valor) => {
    setMensaje(null);
    setForm((f) => {
      const nuevo = { ...f, [campo]: valor };
      if (campo === 'nombre' && !slugTocado) nuevo.slug = aSlug(valor);
      return nuevo;
    });
  };

  const cambiarCaracteristica = (i, campo, valor) =>
    cambiar('caracteristicas', form.caracteristicas.map((c, j) => (j === i ? { ...c, [campo]: valor } : c)));

  // ---------- Fotos ----------
  const subirFotos = async (productoId, slug, archivos, ordenInicial) => {
    const nuevas = [];
    for (let i = 0; i < archivos.length; i++) {
      const { blob, tipo, ext } = await prepararFoto(archivos[i]);
      const ruta = `${slug}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: errSubida } = await sb.storage.from(CARPETA_FOTOS).upload(ruta, blob, { contentType: tipo, upsert: false });
      if (errSubida) throw new Error('No se pudo subir una foto: ' + errSubida.message);
      const { data, error } = await sb
        .from('producto_imagenes')
        .insert({ producto_id: productoId, ruta, alt: form.nombre, orden: ordenInicial + i })
        .select('id, ruta, orden')
        .single();
      if (error) throw new Error('La foto subió pero no se pudo asociar al producto.');
      nuevas.push(data);
    }
    return nuevas;
  };

  const elegirFotos = async (e) => {
    const archivos = [...(e.target.files || [])].filter((a) => a.type.startsWith('image/'));
    e.target.value = '';
    if (!archivos.length) return;
    if (esNuevo) {
      setPendientes((p) => [...p, ...archivos.map((archivo) => ({ archivo, vista: URL.createObjectURL(archivo) }))]);
      return;
    }
    setSubiendo(true);
    setMensaje(null);
    try {
      const orden = fotos.length ? Math.max(...fotos.map((f) => f.orden)) + 1 : 0;
      const nuevas = await subirFotos(form.id, form.slug, archivos, orden);
      setFotos((f) => [...f, ...nuevas]);
      setMensaje({ tipo: 'ok', texto: nuevas.length === 1 ? 'Foto agregada.' : `${nuevas.length} fotos agregadas.` });
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message });
    }
    setSubiendo(false);
  };

  const hacerPrincipal = async (fotoId) => {
    const ordenadas = [fotos.find((f) => f.id === fotoId), ...fotos.filter((f) => f.id !== fotoId)].map((f, i) => ({ ...f, orden: i }));
    setFotos(ordenadas);
    const resultados = await Promise.all(ordenadas.map((f) => sb.from('producto_imagenes').update({ orden: f.orden }).eq('id', f.id)));
    if (resultados.some((r) => r.error)) setMensaje({ tipo: 'error', texto: 'No se pudo cambiar la foto principal.' });
  };

  const quitarFoto = async (foto) => {
    if (!window.confirm('¿Quitar esta foto del producto?')) return;
    const { error } = await sb.from('producto_imagenes').delete().eq('id', foto.id);
    if (error) { setMensaje({ tipo: 'error', texto: 'No se pudo quitar la foto.' }); return; }
    if (!foto.ruta.startsWith('/')) await sb.storage.from(CARPETA_FOTOS).remove([foto.ruta]);
    setFotos((f) => f.filter((x) => x.id !== foto.id));
  };

  // ---------- Guardar ----------
  const guardar = async (e) => {
    e.preventDefault();
    const nombre = form.nombre.trim();
    const slug = aSlug(form.slug || nombre);
    if (!nombre) { setMensaje({ tipo: 'error', texto: 'Escribe el nombre del producto.' }); return; }
    if (!slug) { setMensaje({ tipo: 'error', texto: 'La dirección del producto no es válida.' }); return; }
    const precio = String(form.precio).trim() === '' ? null : Math.round(Number(String(form.precio).replace(/\D/g, '')));

    const datos = {
      nombre,
      slug,
      descripcion: form.descripcion.trim() || null,
      categoria_slug: form.categoria_slug,
      publico: form.publico,
      estilo_slug: form.estilo_slug || null,
      precio,
      stock: Math.max(0, Math.round(Number(form.stock) || 0)),
      stock_minimo: Math.max(0, Math.round(Number(form.stock_minimo) || 0)),
      destacado: form.destacado,
      etiqueta: form.etiqueta || null,
      visible: form.visible,
      caracteristicas: form.caracteristicas
        .map((c) => ({ nombre: c.nombre.trim(), valor: c.valor.trim() }))
        .filter((c) => c.nombre && c.valor),
    };

    setGuardando(true);
    setMensaje(null);
    const consulta = esNuevo
      ? sb.from('productos').insert(datos).select('id').single()
      : sb.from('productos').update(datos).eq('id', form.id).select('id').single();
    const { data, error } = await consulta;

    if (error) {
      setGuardando(false);
      setMensaje({
        tipo: 'error',
        texto: error.code === '23505' ? 'Ya existe otro producto con esa dirección. Cambia el nombre o la dirección.' : 'No se pudo guardar. Revisa los datos e intenta de nuevo.',
      });
      return;
    }

    const costo = String(form.costo).trim() === '' ? null : Math.round(Number(String(form.costo).replace(/\D/g, '')));
    if (costo !== null) {
      await sb.from('producto_costos').upsert({ producto_id: data.id, costo, actualizado_en: new Date().toISOString() });
    } else if (!esNuevo) {
      await sb.from('producto_costos').delete().eq('producto_id', data.id);
    }

    if (esNuevo) {
      try {
        if (pendientes.length) await subirFotos(data.id, slug, pendientes.map((p) => p.archivo), 0);
      } catch (err) {
        setGuardando(false);
        router.replace(`/admin/producto/${data.id}`);
        alert('El producto se creó, pero ' + err.message.toLowerCase() + ' Puedes volver a intentarlo desde esta pantalla.');
        return;
      }
      router.replace('/admin/productos');
      return;
    }
    setForm((f) => ({ ...f, ...datos, descripcion: datos.descripcion || '', estilo_slug: datos.estilo_slug || '', etiqueta: datos.etiqueta || '', precio: datos.precio ?? '', costo: costo ?? '' }));
    setGuardando(false);
    setMensaje({ tipo: 'ok', texto: 'Cambios guardados. Ya se ven en la tienda.' });
  };

  const borrar = async () => {
    if (!window.confirm(`¿Borrar "${form.nombre}" para siempre? Esto no se puede deshacer.\n\nSi solo quieres que no se vea en la tienda, desmarca "Mostrar en la tienda".`)) return;
    const rutas = fotos.map((f) => f.ruta).filter((r) => !r.startsWith('/'));
    const { error } = await sb.from('productos').delete().eq('id', form.id);
    if (error) { setMensaje({ tipo: 'error', texto: 'No se pudo borrar el producto.' }); return; }
    if (rutas.length) await sb.storage.from(CARPETA_FOTOS).remove(rutas);
    router.replace('/admin/productos');
  };

  const todasLasFotos = [
    ...fotos.map((f) => ({ clave: f.id, src: urlFoto(f.ruta), guardada: f })),
    ...pendientes.map((p, i) => ({ clave: p.vista, src: p.vista, indice: i })),
  ];

  return (
    <form onSubmit={guardar} className={styles.editor}>
      <div className={styles.cabecera}>
        <div>
          <Link href="/admin/productos" className={styles.volver}>← Productos</Link>
          <h1 className={styles.titulo}>{esNuevo ? 'Nuevo producto' : form.nombre || 'Producto'}</h1>
        </div>
        {!esNuevo && form.visible && (
          <a href={`/producto/${form.slug}`} target="_blank" rel="noreferrer" className={styles.botonSecundario}>Ver en la tienda ↗</a>
        )}
      </div>

      <fieldset disabled={soloLectura || guardando} className={styles.columnas}>
        <section className={styles.bloque}>
          <h2 className={styles.subtitulo}>Fotos</h2>
          <p className={styles.suave}>La primera es la principal: es la que sale en el catálogo.</p>
          <div className={styles.fotos}>
            {todasLasFotos.map((f, i) => (
              <figure key={f.clave} className={styles.foto}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.src} alt="" />
                {i === 0 && <span className={styles.principal}>Principal</span>}
                {!soloLectura && (
                  <figcaption>
                    {f.guardada && i > 0 && <button type="button" onClick={() => hacerPrincipal(f.guardada.id)}>Hacer principal</button>}
                    <button
                      type="button"
                      onClick={() => (f.guardada ? quitarFoto(f.guardada) : setPendientes((p) => p.filter((_, j) => j !== f.indice)))}
                    >
                      Quitar
                    </button>
                  </figcaption>
                )}
              </figure>
            ))}
            {!soloLectura && (
              <button type="button" className={styles.agregarFoto} onClick={() => entradaFotos.current?.click()} disabled={subiendo}>
                {subiendo ? 'Subiendo…' : '+ Subir foto'}
              </button>
            )}
          </div>
          <input ref={entradaFotos} type="file" accept="image/*" multiple hidden onChange={elegirFotos} />
          {esNuevo && pendientes.length > 0 && <p className={styles.suave}>Las fotos se suben cuando le des Guardar.</p>}
        </section>

        <section className={styles.bloque}>
          <h2 className={styles.subtitulo}>Información</h2>
          <label className={styles.campo}>
            <span>Nombre *</span>
            <input value={form.nombre} onChange={(e) => cambiar('nombre', e.target.value)} placeholder="Topos Corazón calado" />
          </label>
          <label className={styles.campo}>
            <span>Dirección en la tienda</span>
            <div className={styles.conPrefijo}>
              <small>/producto/</small>
              <input value={form.slug} onChange={(e) => { setSlugTocado(true); cambiar('slug', e.target.value); }} onBlur={() => cambiar('slug', aSlug(form.slug))} />
            </div>
          </label>
          <label className={styles.campo}>
            <span>Descripción</span>
            <textarea rows={3} value={form.descripcion} onChange={(e) => cambiar('descripcion', e.target.value)} placeholder="Corazón calado de contorno fino, ligero y delicado." />
          </label>
          <div className={styles.dosColumnas}>
            <label className={styles.campo}>
              <span>Categoría</span>
              <select value={form.categoria_slug} onChange={(e) => cambiar('categoria_slug', e.target.value)}>
                {opciones.categorias.map((c) => <option key={c.slug} value={c.slug}>{c.nombre}</option>)}
              </select>
            </label>
            <label className={styles.campo}>
              <span>Para quién</span>
              <select value={form.publico} onChange={(e) => cambiar('publico', e.target.value)}>
                <option value="ella">Ella</option>
                <option value="el">Él</option>
                <option value="unisex">Ambos (unisex)</option>
              </select>
            </label>
            <label className={styles.campo}>
              <span>Estilo</span>
              <select value={form.estilo_slug} onChange={(e) => cambiar('estilo_slug', e.target.value)}>
                <option value="">Sin estilo</option>
                {opciones.estilos.map((s) => <option key={s.slug} value={s.slug}>{s.nombre}</option>)}
              </select>
            </label>
            <label className={styles.campo}>
              <span>Precio de venta (pesos)</span>
              <input inputMode="numeric" value={form.precio} onChange={(e) => cambiar('precio', e.target.value.replace(/[^\d]/g, ''))} placeholder="Por confirmar" />
            </label>
            <label className={styles.campo}>
              <span>Costo (pesos · solo lo ve el equipo)</span>
              <input inputMode="numeric" value={form.costo} onChange={(e) => cambiar('costo', e.target.value.replace(/[^\d]/g, ''))} placeholder="Lo que te cuesta a ti" />
            </label>
          </div>
        </section>

        <section className={styles.bloque}>
          <h2 className={styles.subtitulo}>Características</h2>
          <p className={styles.suave}>Salen en la ficha del producto. Ejemplo: Material — Oro de 18 kilates.</p>
          {form.caracteristicas.map((c, i) => (
            <div key={i} className={styles.caracteristica}>
              <input value={c.nombre} onChange={(e) => cambiarCaracteristica(i, 'nombre', e.target.value)} placeholder="Nombre (Peso)" aria-label="Nombre de la característica" />
              <input value={c.valor} onChange={(e) => cambiarCaracteristica(i, 'valor', e.target.value)} placeholder="Valor (0,8 g)" aria-label="Valor de la característica" />
              {!soloLectura && (
                <button type="button" aria-label="Quitar característica" onClick={() => cambiar('caracteristicas', form.caracteristicas.filter((_, j) => j !== i))}>×</button>
              )}
            </div>
          ))}
          {!soloLectura && (
            <button type="button" className={styles.enlaceBoton} onClick={() => cambiar('caracteristicas', [...form.caracteristicas, { nombre: '', valor: '' }])}>
              + Agregar característica
            </button>
          )}
        </section>

        <section className={styles.bloque}>
          <h2 className={styles.subtitulo}>Inventario y visibilidad</h2>
          <div className={styles.dosColumnas}>
            <label className={styles.campo}>
              <span>Unidades disponibles</span>
              <input type="number" min="0" inputMode="numeric" value={form.stock} onChange={(e) => cambiar('stock', e.target.value)} />
            </label>
            <label className={styles.campo}>
              <span>Avisar &quot;quedan pocos&quot; desde</span>
              <input type="number" min="0" inputMode="numeric" value={form.stock_minimo} onChange={(e) => cambiar('stock_minimo', e.target.value)} />
            </label>
          </div>
          <label className={styles.casilla}>
            <input type="checkbox" checked={form.visible} onChange={(e) => cambiar('visible', e.target.checked)} />
            <span>Mostrar en la tienda <small>Si lo desmarcas, el producto se oculta sin borrarlo.</small></span>
          </label>
          <label className={styles.campo}>
            <span>Etiqueta en el catálogo</span>
            <select value={form.etiqueta} onChange={(e) => cambiar('etiqueta', e.target.value)}>
              <option value="">Ninguna (o &quot;Últimas unidades&quot; automática si quedan 1 o 2)</option>
              <option value="nuevo">Nuevo</option>
              <option value="mas_vendido">Más vendido</option>
              <option value="edicion_limitada">Edición limitada</option>
              <option value="favorito">Favorito</option>
            </select>
          </label>
          <label className={styles.casilla}>
            <input type="checkbox" checked={form.destacado} onChange={(e) => cambiar('destacado', e.target.checked)} />
            <span>Destacado <small>Sale primero cuando el catálogo se ordena por destacados.</small></span>
          </label>
        </section>
      </fieldset>

      {mensaje && <p className={mensaje.tipo === 'ok' ? styles.ok : styles.error} role="status">{mensaje.texto}</p>}

      {!soloLectura && (
        <div className={styles.acciones}>
          <button className={styles.botonPrincipal} disabled={guardando || subiendo}>
            {guardando ? 'Guardando…' : esNuevo ? 'Crear producto' : 'Guardar cambios'}
          </button>
          <Link href="/admin/productos" className={styles.botonSecundario}>Cancelar</Link>
          {!esNuevo && esAdmin && (
            <button type="button" className={styles.botonPeligro} onClick={borrar}>Borrar producto</button>
          )}
        </div>
      )}
    </form>
  );
}
