'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { clienteNavegador } from '@/lib/supabase';
import { useSesion } from './SesionAdmin';
import { EstadoVenta } from './HistorialVentas';
import { CANALES, ESTADOS, METODOS, fechaHora, pesos } from './utiles';
import styles from './admin.module.css';

// Detalle completo de una venta: productos, dinero, cliente, envío, fechas y estado.
export default function DetalleVenta({ id }) {
  const { puedeEditar, esAdmin } = useSesion();
  const params = useSearchParams();
  const router = useRouter();
  const sb = clienteNavegador();
  const [venta, setVenta] = useState(null);
  const [vendedor, setVendedor] = useState('');
  const [mensaje, setMensaje] = useState(
    params.get('nueva') ? { tipo: 'ok', texto: 'Venta registrada. El inventario ya se actualizó.' }
      : params.get('editada') ? { tipo: 'ok', texto: 'Venta actualizada. El inventario ya se ajustó.' } : null,
  );
  const [cambiando, setCambiando] = useState(false);

  const cargar = useCallback(async () => {
    const { data, error } = await sb
      .from('pedidos')
      .select('*, pedido_items(id, nombre, cantidad, precio_unitario, producto_id, pedido_item_costos(costo_unitario))')
      .eq('id', id)
      .maybeSingle();
    if (error || !data) { setMensaje({ tipo: 'error', texto: 'No se encontró esta venta.' }); return; }
    setVenta(data);
    if (data.registrado_por) {
      const { data: eq } = await sb.rpc('nombres_equipo');
      setVendedor(eq?.find((x) => x.user_id === data.registrado_por)?.nombre || '');
    }
  }, [id, sb]);

  useEffect(() => { cargar(); }, [cargar]);

  if (!venta) return mensaje?.tipo === 'error' ? <p className={styles.error}>{mensaje.texto}</p> : <p className={styles.suave}>Cargando…</p>;

  const costo = venta.pedido_items.reduce((s, i) => s + i.cantidad * (i.pedido_item_costos?.costo_unitario || 0), 0);
  const neto = venta.subtotal - venta.descuento;
  const margen = neto - costo;
  const unidades = venta.pedido_items.reduce((s, i) => s + i.cantidad, 0);
  const c = venta.datos_contacto || {};
  const puedeBorrar = esAdmin || (venta.es_prueba && puedeEditar);

  const cambiarEstado = async (nuevo) => {
    if (nuevo === venta.estado) return;
    if (nuevo === 'cancelado' && !window.confirm(`¿Cancelar la venta #${venta.numero}?${venta.inventario_descontado ? '\n\nLas unidades vuelven al inventario.' : ''}`)) return;
    setCambiando(true); setMensaje(null);
    const { error } = await sb.rpc('cambiar_estado_venta', { p_pedido: venta.id, p_estado: nuevo });
    setCambiando(false);
    if (error) { setMensaje({ tipo: 'error', texto: /unidades/.test(error.message) ? error.message : 'No se pudo cambiar el estado.' }); return; }
    setMensaje({ tipo: 'ok', texto: nuevo === 'cancelado' ? 'Venta cancelada. Las unidades volvieron al inventario.' : `Estado cambiado a "${ESTADOS[nuevo].texto}".` });
    cargar();
  };

  const cambiarTipo = async (prueba) => {
    if (prueba === venta.es_prueba) return;
    setCambiando(true); setMensaje(null);
    const { error } = await sb.rpc('cambiar_tipo_venta', { p_id: venta.id, p_prueba: prueba });
    setCambiando(false);
    if (error) { setMensaje({ tipo: 'error', texto: error.message.includes('administrador') ? 'Solo el administrador puede marcar una venta real como prueba.' : 'No se pudo cambiar el tipo de venta.' }); return; }
    setMensaje({ tipo: 'ok', texto: prueba ? 'Venta marcada como prueba.' : 'Venta marcada como real.' });
    cargar();
  };

  const borrar = async () => {
    const aviso = venta.es_prueba ? 'esta venta de prueba' : `la venta REAL #${venta.numero}`;
    if (!window.confirm(`¿Borrar ${aviso} para siempre?${venta.inventario_descontado && venta.estado !== 'cancelado' ? '\n\nLas unidades vuelven al inventario.' : ''}\n\nEsto no se puede deshacer.`)) return;
    const { error } = await sb.rpc('eliminar_venta', { p_id: venta.id });
    if (error) { setMensaje({ tipo: 'error', texto: error.message.includes('administrador') ? 'Solo el administrador puede borrar ventas reales.' : 'No se pudo borrar la venta.' }); return; }
    router.replace('/admin/ventas');
  };

  const Dato = ({ t, children }) => (children ? <><dt>{t}</dt><dd>{children}</dd></> : null);

  return (
    <>
      <div className={styles.cabecera}>
        <div>
          <Link href="/admin/ventas" className={styles.volver}>← Ventas</Link>
          <h1 className={styles.titulo}>
            Venta #{venta.numero} <EstadoVenta estado={venta.estado} />
            {venta.es_prueba && <span className={`${styles.estado} ${styles.estadoPrueba}`}>Prueba</span>}
          </h1>
          <p className={styles.suave}>{fechaHora(venta.creado_en)} · {CANALES[venta.canal] || venta.canal}{vendedor ? ` · registrada por ${vendedor}` : ''}</p>
        </div>
        {puedeEditar && (
          <div className={styles.accionesCabecera}>
            <div className={styles.segmentos} role="group" aria-label="Tipo de venta">
              <button type="button" aria-pressed={!venta.es_prueba} disabled={cambiando} onClick={() => cambiarTipo(false)}>Venta real</button>
              <button type="button" aria-pressed={venta.es_prueba} disabled={cambiando} onClick={() => cambiarTipo(true)}>Venta de prueba</button>
            </div>
            <Link href={`/admin/ventas/${venta.id}/editar`} className={styles.botonPrincipal}>Editar venta</Link>
          </div>
        )}
      </div>

      {mensaje && <p className={mensaje.tipo === 'ok' ? styles.ok : styles.error} role="status">{mensaje.texto}</p>}

      <div className={styles.metricas}>
        <div className={styles.metrica}><span>Total cobrado</span><strong>{pesos(venta.total)}</strong></div>
        <div className={styles.metrica}><span>Costo</span><strong>{pesos(costo)}</strong></div>
        <div className={styles.metrica}><span>Margen</span><strong>{pesos(margen)}</strong>{neto > 0 && <small>{Math.round((margen / neto) * 100)}% de la venta</small>}</div>
        <div className={styles.metrica}><span>Unidades</span><strong>{unidades}</strong></div>
      </div>

      <div className={styles.columnas}>
        <section className={`${styles.bloque} ${styles.anchoCompleto}`}>
          <h2 className={styles.subtitulo}>Productos</h2>
          <div className={styles.tablaContenedor}>
            <table className={styles.tabla}>
              <thead><tr><th>Producto</th><th className={styles.der}>Cant.</th><th className={styles.der}>Precio c/u</th><th className={styles.der}>Costo c/u</th><th className={styles.der}>Subtotal</th><th className={styles.der}>Margen</th></tr></thead>
              <tbody>
                {venta.pedido_items.map((i) => {
                  const cu = i.pedido_item_costos?.costo_unitario || 0;
                  return (
                    <tr key={i.id}>
                      <td>{i.producto_id ? <Link href={`/admin/producto/${i.producto_id}`}>{i.nombre}</Link> : i.nombre}</td>
                      <td className={styles.der}>{i.cantidad}</td>
                      <td className={styles.der}>{pesos(i.precio_unitario)}</td>
                      <td className={styles.der}>{pesos(cu)}</td>
                      <td className={styles.der}>{pesos(i.cantidad * i.precio_unitario)}</td>
                      <td className={styles.der}>{pesos(i.cantidad * (i.precio_unitario - cu))}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className={styles.totales}>
            <div><span>Subtotal</span><span>{pesos(venta.subtotal)}</span></div>
            {venta.descuento > 0 && <div><span>Descuento</span><span>− {pesos(venta.descuento)}</span></div>}
            {venta.envio > 0 && <div><span>Envío cobrado</span><span>{pesos(venta.envio)}</span></div>}
            <div><span>Total</span><strong>{pesos(venta.total)}</strong></div>
          </div>
        </section>

        <section className={styles.bloque}>
          <h2 className={styles.subtitulo}>Estado</h2>
          {puedeEditar ? (
            <div className={styles.chips} role="group" aria-label="Estado de la venta">
              {Object.entries(ESTADOS).map(([k, v]) => (
                <button key={k} type="button" aria-pressed={venta.estado === k} disabled={cambiando} onClick={() => cambiarEstado(k)}>{v.texto}</button>
              ))}
            </div>
          ) : <EstadoVenta estado={venta.estado} />}
          <dl className={styles.datosCliente}>
            <Dato t="Registrada">{fechaHora(venta.creado_en)}</Dato>
            <Dato t="Pagada">{venta.fecha_pago && fechaHora(venta.fecha_pago)}</Dato>
            <Dato t="Enviada">{venta.fecha_envio && fechaHora(venta.fecha_envio)}</Dato>
            <Dato t="Entregada">{venta.fecha_entrega && fechaHora(venta.fecha_entrega)}</Dato>
            <Dato t="Método de pago">{METODOS[venta.metodo_pago]}</Dato>
            <Dato t="Inventario">{venta.inventario_descontado ? (venta.estado === 'cancelado' ? 'Devuelto (cancelada)' : 'Descontado') : 'No se descontó'}</Dato>
          </dl>
          {venta.notas && <p className={styles.notaVenta}>{venta.notas}</p>}
        </section>

        <section className={styles.bloque}>
          <h2 className={styles.subtitulo}>Cliente y envío</h2>
          {Object.keys(c).length || venta.transportadora || venta.guia ? (
            <dl className={styles.datosCliente}>
              <Dato t="Nombre">{c.nombre}</Dato>
              <Dato t="Teléfono">{c.telefono && <a href={`https://wa.me/57${c.telefono.replace(/\D/g, '').replace(/^57/, '')}`} target="_blank" rel="noreferrer">{c.telefono}</a>}</Dato>
              <Dato t="Documento">{c.documento}</Dato>
              <Dato t="Correo">{c.correo && <a href={`mailto:${c.correo}`}>{c.correo}</a>}</Dato>
              <Dato t="Ciudad">{c.ciudad}</Dato>
              <Dato t="Dirección">{c.direccion}</Dato>
              <Dato t="Transportadora">{venta.transportadora}</Dato>
              <Dato t="Guía">{venta.guia}</Dato>
            </dl>
          ) : <p className={styles.suave}>Sin datos del cliente.</p>}
          {venta.cliente_id && <p className={styles.suave}>Compra hecha desde la tienda con cuenta de cliente.</p>}
        </section>
      </div>

      {puedeBorrar && (
        <div className={styles.zonaPeligro}>
          <button type="button" className={styles.botonPeligro} onClick={borrar}>{venta.es_prueba ? 'Borrar venta de prueba' : 'Borrar venta'}</button>
        </div>
      )}
    </>
  );
}
