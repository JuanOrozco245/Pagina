'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { clienteNavegador, urlFoto } from '@/lib/supabase';
import { useSesion } from './SesionAdmin';
import { CANALES, ESTADOS, METODOS, clave, pesos } from './utiles';
import styles from './admin.module.css';

const VACIO_CLIENTE = { nombre: '', telefono: '', correo: '', documento: '', ciudad: '', direccion: '' };
const soloNumeros = (v) => String(v ?? '').replace(/\D/g, '');

// Registrar o editar una venta. Cada línea guarda el costo del momento (se puede ajustar).
export default function EditorVenta({ id }) {
  const esNueva = !id;
  const { puedeEditar } = useSesion();
  const router = useRouter();
  const sb = clienteNavegador();
  const [productos, setProductos] = useState(null);
  const [items, setItems] = useState([]); // { clave, producto_id, nombre, stock, foto, cantidad, precio, costo }
  const [buscar, setBuscar] = useState('');
  const [fecha, setFecha] = useState(clave(new Date()));
  const [canal, setCanal] = useState('whatsapp');
  const [metodo, setMetodo] = useState('');
  const [estado, setEstado] = useState('pagado');
  const [esPrueba, setEsPrueba] = useState(false);
  const [descuento, setDescuento] = useState('');
  const [envio, setEnvio] = useState('');
  const [cliente, setCliente] = useState(VACIO_CLIENTE);
  const [transportadora, setTransportadora] = useState('');
  const [guia, setGuia] = useState('');
  const [notas, setNotas] = useState('');
  const [descontar, setDescontar] = useState(true);
  const [original, setOriginal] = useState(null); // venta antes de editar
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    sb.from('productos').select('id, nombre, precio, stock, producto_imagenes(ruta, orden), producto_costos(costo)').order('nombre')
      .then(({ data }) => setProductos(data || []));
    if (esNueva) return;
    sb.from('pedidos')
      .select('*, pedido_items(id, producto_id, nombre, cantidad, precio_unitario, pedido_item_costos(costo_unitario))')
      .eq('id', id).maybeSingle()
      .then(({ data, error: err }) => {
        if (err || !data) { setError('No se encontró esta venta.'); return; }
        setOriginal(data);
        const f = new Date(data.creado_en);
        setFecha(clave(f));
        setCanal(data.canal || 'otro');
        setMetodo(data.metodo_pago || '');
        setEstado(data.estado);
        setEsPrueba(Boolean(data.es_prueba));
        setDescuento(data.descuento ? String(data.descuento) : '');
        setEnvio(data.envio ? String(data.envio) : '');
        setCliente({ ...VACIO_CLIENTE, ...(data.datos_contacto || {}) });
        setTransportadora(data.transportadora || '');
        setGuia(data.guia || '');
        setNotas(data.notas || '');
        setDescontar(data.inventario_descontado);
        setItems(data.pedido_items.map((i) => ({
          clave: i.id, producto_id: i.producto_id, nombre: i.nombre, stock: null, foto: null,
          cantidad: i.cantidad, precio: i.precio_unitario, costo: i.pedido_item_costos?.costo_unitario ?? '', original: i.cantidad,
        })));
      });
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Completa stock y foto de las líneas cargadas al editar
  useEffect(() => {
    if (!productos) return;
    setItems((l) => l.map((i) => {
      const p = productos.find((x) => x.id === i.producto_id);
      if (!p) return i;
      const f = [...(p.producto_imagenes || [])].sort((a, b) => a.orden - b.orden)[0];
      return { ...i, stock: p.stock, foto: f ? urlFoto(f.ruta) : null };
    }));
  }, [productos]);

  const opciones = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return (productos || []).filter((p) => !items.some((i) => i.producto_id === p.id) && (!q || p.nombre.toLowerCase().includes(q))).slice(0, 8);
  }, [productos, items, buscar]);

  if (!puedeEditar) return <p className={styles.error}>Tu cargo no permite registrar ni editar ventas.</p>;
  if (!esNueva && !original) return error ? <p className={styles.error}>{error}</p> : <p className={styles.suave}>Cargando venta…</p>;

  const agregar = (p) => {
    const f = [...(p.producto_imagenes || [])].sort((a, b) => a.orden - b.orden)[0];
    setItems((l) => [...l, {
      clave: p.id + Date.now(), producto_id: p.id, nombre: p.nombre, stock: p.stock, foto: f ? urlFoto(f.ruta) : null,
      cantidad: 1, precio: p.precio ?? '', costo: p.producto_costos?.costo ?? '', original: 0,
    }]);
    setBuscar(''); setError('');
  };
  const agregarLibre = () => setItems((l) => [...l, { clave: 'libre' + Date.now(), producto_id: null, nombre: '', stock: null, foto: null, cantidad: 1, precio: '', costo: '', original: 0 }]);
  const cambiar = (k, campo, valor) => { setError(''); setItems((l) => l.map((i) => (i.clave === k ? { ...i, [campo]: valor } : i))); };

  const subtotal = items.reduce((s, i) => s + (Number(i.precio) || 0) * (Number(i.cantidad) || 0), 0);
  const desc = Math.min(Number(descuento) || 0, subtotal);
  const env = Number(envio) || 0;
  const total = subtotal - desc + env;
  const costo = items.reduce((s, i) => s + (Number(i.costo) || 0) * (Number(i.cantidad) || 0), 0);
  const margen = subtotal - desc - costo;
  // Unidades disponibles para una línea (al editar, cuenta lo que esta venta ya había apartado)
  const disponible = (i) => (i.stock == null ? null : i.stock + (original?.inventario_descontado && original?.estado !== 'cancelado' ? i.original : 0));

  const guardar = async (e) => {
    e.preventDefault();
    if (!items.length) { setError('Agrega al menos un producto.'); return; }
    for (const i of items) {
      if (!i.producto_id && !i.nombre.trim()) { setError('Escribe el nombre del producto personalizado.'); return; }
      if (!(Number(i.cantidad) > 0)) { setError(`La cantidad de "${i.nombre}" debe ser mayor que 0.`); return; }
      if (soloNumeros(i.precio) === '') { setError(`Escribe el precio de "${i.nombre || 'producto'}".`); return; }
      const disp = disponible(i);
      if (descontar && estado !== 'cancelado' && disp != null && Number(i.cantidad) > disp) {
        setError(`Solo hay ${disp} unidades de "${i.nombre}". Ajusta la cantidad o el inventario.`); return;
      }
    }
    const [a, m, d] = fecha.split('-').map(Number);
    const original_dia = original ? clave(new Date(original.creado_en)) : null;
    const cuando = original && fecha === original_dia ? new Date(original.creado_en)
      : fecha === clave(new Date()) ? new Date() : new Date(a, m - 1, d, 12, 0, 0);
    const contacto = Object.fromEntries(Object.entries(cliente).map(([k, v]) => [k, String(v || '').trim()]).filter(([, v]) => v));

    setGuardando(true); setError('');
    const { data, error: err } = await sb.rpc('guardar_venta', {
      p_id: id || null,
      p_datos: {
        items: items.map((i) => ({
          producto_id: i.producto_id, nombre: i.nombre.trim(), cantidad: Number(i.cantidad),
          precio_unitario: Number(soloNumeros(i.precio)), ...(soloNumeros(i.costo) !== '' ? { costo_unitario: Number(soloNumeros(i.costo)) } : {}),
        })),
        contacto, canal, estado, fecha: cuando.toISOString(), notas, descontar, metodo_pago: metodo,
        descuento: desc, envio: env, es_prueba: esPrueba, transportadora, guia,
      },
    });
    if (err) {
      setGuardando(false);
      setError(/unidades|existe|nombre|permiso/i.test(err.message) ? err.message : 'No se pudo guardar la venta. Revisa los datos e intenta de nuevo.');
      return;
    }
    router.replace(`/admin/ventas/${data}?${esNueva ? 'nueva' : 'editada'}=1`);
  };

  const c = (k) => (e) => setCliente({ ...cliente, [k]: e.target.value });

  return (
    <form onSubmit={guardar} className={styles.editor}>
      <div className={styles.cabecera}>
        <div>
          <Link href={esNueva ? '/admin/ventas' : `/admin/ventas/${id}`} className={styles.volver}>← {esNueva ? 'Ventas' : `Venta #${original.numero}`}</Link>
          <h1 className={styles.titulo}>{esNueva ? 'Registrar venta' : `Editar venta #${original.numero}`}</h1>
        </div>
      </div>

      <div className={styles.tipoVenta} role="radiogroup" aria-label="Tipo de venta">
        <button type="button" role="radio" aria-checked={!esPrueba} className={!esPrueba ? styles.tipoReal : undefined} onClick={() => setEsPrueba(false)}>
          <strong>Venta real</strong>
          <span>Venta normal del negocio</span>
        </button>
        <button type="button" role="radio" aria-checked={esPrueba} className={esPrueba ? styles.tipoPrueba : undefined} onClick={() => setEsPrueba(true)}>
          <strong>Venta de prueba</strong>
          <span>Para practicar · se puede borrar cuando quieras</span>
        </button>
      </div>

      <fieldset disabled={guardando} className={styles.columnas}>
        <section className={`${styles.bloque} ${styles.anchoCompleto}`}>
          <div className={styles.cabeceraBloque}>
            <h2 className={styles.subtitulo}>Productos</h2>
            <button type="button" className={styles.enlaceBoton} onClick={agregarLibre}>+ Producto personalizado</button>
          </div>
          <div className={styles.buscadorProductos}>
            <input type="search" className={styles.buscador} placeholder={productos ? 'Escribe para buscar una joya y tócala para agregarla' : 'Cargando productos…'} value={buscar} onChange={(e) => setBuscar(e.target.value)} aria-label="Buscar producto" />
            {(buscar || items.length === 0) && opciones.length > 0 && (
              <ul className={styles.opciones}>
                {opciones.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => agregar(p)}>
                      <span>{p.nombre}</span>
                      <span className={styles.suave}>{p.precio != null ? pesos(p.precio) : 'Sin precio'} · costo {p.producto_costos?.costo != null ? pesos(p.producto_costos.costo) : '—'} · {p.stock} disp.</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {items.length > 0 && (
            <ul className={styles.lineasVenta}>
              {items.map((i) => {
                const disp = disponible(i);
                return (
                  <li key={i.clave} className={styles.lineaCompleta}>
                    <div className={styles.miniatura}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {i.foto ? <img src={i.foto} alt="" /> : <span>{i.producto_id ? '' : 'Libre'}</span>}
                    </div>
                    <div className={styles.datos}>
                      {i.producto_id ? <span className={styles.nombre}>{i.nombre}</span> : (
                        <input className={styles.inputLinea} value={i.nombre} placeholder="Nombre del producto" onChange={(e) => cambiar(i.clave, 'nombre', e.target.value)} aria-label="Nombre del producto" />
                      )}
                      <span className={styles.suave}>{disp == null ? 'No mueve inventario' : `${disp} disponibles`}</span>
                    </div>
                    <label className={styles.campoMini}><span>Cantidad</span>
                      <input type="number" min="1" inputMode="numeric" value={i.cantidad} onChange={(e) => cambiar(i.clave, 'cantidad', e.target.value)} />
                    </label>
                    <label className={styles.campoMini}><span>Precio c/u</span>
                      <input inputMode="numeric" value={i.precio} placeholder="$" onChange={(e) => cambiar(i.clave, 'precio', soloNumeros(e.target.value))} />
                    </label>
                    <label className={styles.campoMini}><span>Costo c/u</span>
                      <input inputMode="numeric" value={i.costo} placeholder="$" onChange={(e) => cambiar(i.clave, 'costo', soloNumeros(e.target.value))} />
                    </label>
                    <strong className={styles.subtotal}>{pesos((Number(i.precio) || 0) * (Number(i.cantidad) || 0))}</strong>
                    <button type="button" className={styles.quitarLinea} aria-label={`Quitar ${i.nombre}`} onClick={() => setItems((l) => l.filter((x) => x.clave !== i.clave))}>×</button>
                  </li>
                );
              })}
            </ul>
          )}

          <div className={styles.cuentas}>
            <label className={styles.campoMini}><span>Descuento</span>
              <input inputMode="numeric" value={descuento} placeholder="$0" onChange={(e) => setDescuento(soloNumeros(e.target.value))} />
            </label>
            <label className={styles.campoMini}><span>Envío cobrado</span>
              <input inputMode="numeric" value={envio} placeholder="$0" onChange={(e) => setEnvio(soloNumeros(e.target.value))} />
            </label>
            <div className={styles.totales}>
              <div><span>Subtotal</span><span>{pesos(subtotal)}</span></div>
              {desc > 0 && <div><span>Descuento</span><span>− {pesos(desc)}</span></div>}
              {env > 0 && <div><span>Envío</span><span>{pesos(env)}</span></div>}
              <div><span>Total</span><strong>{pesos(total)}</strong></div>
              <div><span>Costo</span><span>{pesos(costo)}</span></div>
              <div><span>Margen</span><span>{pesos(margen)}{subtotal - desc > 0 ? ` · ${Math.round((margen / (subtotal - desc)) * 100)}%` : ''}</span></div>
            </div>
          </div>
        </section>

        <section className={styles.bloque}>
          <h2 className={styles.subtitulo}>Venta</h2>
          <div className={styles.dosColumnas}>
            <label className={styles.campo}><span>Fecha</span>
              <input type="date" value={fecha} max={clave(new Date())} onChange={(e) => setFecha(e.target.value)} />
            </label>
            <label className={styles.campo}><span>Estado</span>
              <select value={estado} onChange={(e) => setEstado(e.target.value)}>
                {Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>{v.texto}</option>)}
              </select>
            </label>
            <label className={styles.campo}><span>Canal</span>
              <select value={canal} onChange={(e) => setCanal(e.target.value)}>
                {Object.entries(CANALES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className={styles.campo}><span>Método de pago</span>
              <select value={metodo} onChange={(e) => setMetodo(e.target.value)}>
                <option value="">Sin definir</option>
                {Object.entries(METODOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </div>
          <label className={styles.casilla}>
            <input type="checkbox" checked={descontar} onChange={(e) => setDescontar(e.target.checked)} />
            <span>Descontar del inventario <small>Desmárcalo si estas unidades ya se descontaron antes.</small></span>
          </label>
          <div className={styles.dosColumnas}>
            <label className={styles.campo}><span>Transportadora</span>
              <input value={transportadora} onChange={(e) => setTransportadora(e.target.value)} placeholder="Servientrega, Interrapidísimo…" />
            </label>
            <label className={styles.campo}><span>Número de guía</span>
              <input value={guia} onChange={(e) => setGuia(e.target.value)} />
            </label>
          </div>
          <label className={styles.campo}><span>Notas internas</span>
            <textarea rows={2} value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Ejemplo: empaque de regalo" />
          </label>
        </section>

        <section className={styles.bloque}>
          <h2 className={styles.subtitulo}>Cliente</h2>
          <label className={styles.campo}><span>Nombre</span><input value={cliente.nombre} onChange={c('nombre')} placeholder="María Gómez" /></label>
          <div className={styles.dosColumnas}>
            <label className={styles.campo}><span>Teléfono</span><input type="tel" value={cliente.telefono} onChange={c('telefono')} placeholder="300 123 4567" /></label>
            <label className={styles.campo}><span>Documento</span><input value={cliente.documento} onChange={c('documento')} placeholder="Cédula o NIT" /></label>
            <label className={styles.campo}><span>Correo</span><input type="email" value={cliente.correo} onChange={c('correo')} /></label>
            <label className={styles.campo}><span>Ciudad</span><input value={cliente.ciudad} onChange={c('ciudad')} /></label>
          </div>
          <label className={styles.campo}><span>Dirección</span><input value={cliente.direccion} onChange={c('direccion')} /></label>
        </section>
      </fieldset>

      {error && <p className={styles.error} role="alert">{error}</p>}

      <div className={styles.acciones}>
        <button className={styles.botonPrincipal} disabled={guardando}>
          {guardando ? 'Guardando…' : `${esNueva ? 'Registrar venta' : 'Guardar cambios'} · ${pesos(total)}`}
        </button>
        <Link href={esNueva ? '/admin/ventas' : `/admin/ventas/${id}`} className={styles.botonSecundario}>Cancelar</Link>
      </div>
    </form>
  );
}
