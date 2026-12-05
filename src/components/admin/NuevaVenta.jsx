'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { clienteNavegador, urlFoto } from '@/lib/supabase';
import { useSesion } from './SesionAdmin';
import { CANALES, clave, pesos } from './utiles';
import styles from './admin.module.css';

const ESTADOS_NUEVA = { pagado: 'Pagada', pendiente: 'Pendiente de pago', enviado: 'Enviada', entregado: 'Entregada' };

// Formulario para registrar una venta: se descuenta del inventario al guardar.
export default function NuevaVenta() {
  const { puedeEditar } = useSesion();
  const router = useRouter();
  const sb = clienteNavegador();
  const [productos, setProductos] = useState(null);
  const [items, setItems] = useState([]); // { id, nombre, stock, foto, cantidad, precio }
  const [buscar, setBuscar] = useState('');
  const [fecha, setFecha] = useState(clave(new Date()));
  const [canal, setCanal] = useState('whatsapp');
  const [estado, setEstado] = useState('pagado');
  const [cliente, setCliente] = useState({ nombre: '', telefono: '', correo: '' });
  const [notas, setNotas] = useState('');
  const [descontar, setDescontar] = useState(true);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    sb.from('productos').select('id, nombre, precio, stock, producto_imagenes(ruta, orden)').order('nombre').then(({ data }) => setProductos(data || []));
  }, [sb]);

  const opciones = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return (productos || []).filter((p) => !items.some((i) => i.id === p.id) && (!q || p.nombre.toLowerCase().includes(q))).slice(0, 8);
  }, [productos, items, buscar]);

  if (!puedeEditar) return <p className={styles.error}>Tu cargo no permite registrar ventas.</p>;

  const agregar = (p) => {
    const foto = [...(p.producto_imagenes || [])].sort((a, b) => a.orden - b.orden)[0];
    setItems((l) => [...l, { id: p.id, nombre: p.nombre, stock: p.stock, foto: foto ? urlFoto(foto.ruta) : null, cantidad: 1, precio: p.precio ?? '' }]);
    setBuscar('');
    setError('');
  };
  const cambiar = (id, campo, valor) => { setError(''); setItems((l) => l.map((i) => (i.id === id ? { ...i, [campo]: valor } : i))); };
  const total = items.reduce((s, i) => s + (Number(i.precio) || 0) * (Number(i.cantidad) || 0), 0);

  const guardar = async (e) => {
    e.preventDefault();
    if (!items.length) { setError('Agrega al menos un producto a la venta.'); return; }
    const sinPrecio = items.find((i) => String(i.precio).trim() === '');
    if (sinPrecio) { setError(`Escribe el precio de "${sinPrecio.nombre}".`); return; }
    const malo = items.find((i) => !(Number(i.cantidad) > 0));
    if (malo) { setError(`La cantidad de "${malo.nombre}" debe ser mayor que 0.`); return; }
    if (descontar) {
      const falta = items.find((i) => Number(i.cantidad) > i.stock);
      if (falta) { setError(`Solo quedan ${falta.stock} unidades de "${falta.nombre}". Ajusta la cantidad o el inventario.`); return; }
    }

    const [a, m, d] = fecha.split('-').map(Number);
    const esHoy = fecha === clave(new Date());
    const cuando = esHoy ? new Date() : new Date(a, m - 1, d, 12, 0, 0);
    const contacto = Object.fromEntries(Object.entries(cliente).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));

    setGuardando(true);
    setError('');
    const { data: num, error: err } = await sb.rpc('registrar_venta', {
      p_items: items.map((i) => ({ producto_id: i.id, cantidad: Number(i.cantidad), precio_unitario: Math.round(Number(i.precio)) })),
      p_contacto: contacto,
      p_canal: canal,
      p_estado: estado,
      p_fecha: cuando.toISOString(),
      p_notas: notas,
      p_descontar: descontar,
    });
    if (err) {
      setGuardando(false);
      setError(err.message.includes('unidades') ? err.message.replace(/^.*?No hay/, 'No hay') : 'No se pudo registrar la venta. Intenta de nuevo.');
      return;
    }
    const { data: ped } = await sb.from('pedidos').select('id').eq('numero', num).maybeSingle();
    router.replace(ped ? `/admin/ventas/${ped.id}?nueva=1` : '/admin/ventas');
  };

  return (
    <form onSubmit={guardar} className={styles.editor}>
      <div className={styles.cabecera}>
        <div>
          <Link href="/admin/ventas" className={styles.volver}>← Ventas</Link>
          <h1 className={styles.titulo}>Registrar venta</h1>
        </div>
      </div>

      <fieldset disabled={guardando} className={styles.columnas}>
        <section className={`${styles.bloque} ${styles.anchoCompleto}`}>
          <h2 className={styles.subtitulo}>Productos</h2>
          <div className={styles.buscadorProductos}>
            <input type="search" className={styles.buscador} placeholder={productos ? 'Escribe para buscar una joya y tócala para agregarla' : 'Cargando productos…'} value={buscar} onChange={(e) => setBuscar(e.target.value)} aria-label="Buscar producto" />
            {(buscar || items.length === 0) && opciones.length > 0 && (
              <ul className={styles.opciones}>
                {opciones.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => agregar(p)}>
                      <span>{p.nombre}</span>
                      <span className={styles.suave}>{p.precio != null ? pesos(p.precio) : 'Sin precio'} · {p.stock} disponibles</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {items.length > 0 && (
            <ul className={styles.lineasVenta}>
              {items.map((i) => (
                <li key={i.id}>
                  <div className={styles.miniatura}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {i.foto ? <img src={i.foto} alt="" /> : <span>Sin foto</span>}
                  </div>
                  <div className={styles.datos}>
                    <span className={styles.nombre}>{i.nombre}</span>
                    <span className={styles.suave}>{i.stock} disponibles</span>
                  </div>
                  <label className={styles.campoMini}>
                    <span>Cantidad</span>
                    <input type="number" min="1" inputMode="numeric" value={i.cantidad} onChange={(e) => cambiar(i.id, 'cantidad', e.target.value)} />
                  </label>
                  <label className={styles.campoMini}>
                    <span>Precio c/u</span>
                    <input inputMode="numeric" value={i.precio} placeholder="$" onChange={(e) => cambiar(i.id, 'precio', e.target.value.replace(/\D/g, ''))} />
                  </label>
                  <strong className={styles.subtotal}>{pesos((Number(i.precio) || 0) * (Number(i.cantidad) || 0))}</strong>
                  <button type="button" className={styles.quitarLinea} aria-label={`Quitar ${i.nombre}`} onClick={() => setItems((l) => l.filter((x) => x.id !== i.id))}>×</button>
                </li>
              ))}
            </ul>
          )}
          <div className={styles.totalVenta}><span>Total</span><strong>{pesos(total)}</strong></div>
        </section>

        <section className={styles.bloque}>
          <h2 className={styles.subtitulo}>Datos de la venta</h2>
          <div className={styles.dosColumnas}>
            <label className={styles.campo}>
              <span>Fecha</span>
              <input type="date" value={fecha} max={clave(new Date())} onChange={(e) => setFecha(e.target.value)} />
            </label>
            <label className={styles.campo}>
              <span>Canal</span>
              <select value={canal} onChange={(e) => setCanal(e.target.value)}>
                {Object.entries(CANALES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className={styles.campo}>
              <span>Estado</span>
              <select value={estado} onChange={(e) => setEstado(e.target.value)}>
                {Object.entries(ESTADOS_NUEVA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </div>
          <label className={styles.casilla}>
            <input type="checkbox" checked={descontar} onChange={(e) => setDescontar(e.target.checked)} />
            <span>Descontar del inventario <small>Desmárcalo solo si estas unidades ya se descontaron antes.</small></span>
          </label>
          <label className={styles.campo}>
            <span>Notas (opcional)</span>
            <textarea rows={2} value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Ejemplo: empaque de regalo, entrega el sábado" />
          </label>
        </section>

        <section className={styles.bloque}>
          <h2 className={styles.subtitulo}>Cliente (opcional)</h2>
          <label className={styles.campo}>
            <span>Nombre</span>
            <input value={cliente.nombre} onChange={(e) => setCliente({ ...cliente, nombre: e.target.value })} placeholder="María Gómez" />
          </label>
          <div className={styles.dosColumnas}>
            <label className={styles.campo}>
              <span>Teléfono</span>
              <input type="tel" value={cliente.telefono} onChange={(e) => setCliente({ ...cliente, telefono: e.target.value })} placeholder="300 123 4567" />
            </label>
            <label className={styles.campo}>
              <span>Correo</span>
              <input type="email" value={cliente.correo} onChange={(e) => setCliente({ ...cliente, correo: e.target.value })} placeholder="maria@correo.com" />
            </label>
          </div>
        </section>
      </fieldset>

      {error && <p className={styles.error} role="alert">{error}</p>}

      <div className={styles.acciones}>
        <button className={styles.botonPrincipal} disabled={guardando}>{guardando ? 'Guardando…' : `Registrar venta · ${pesos(total)}`}</button>
        <Link href="/admin/ventas" className={styles.botonSecundario}>Cancelar</Link>
      </div>
    </form>
  );
}
