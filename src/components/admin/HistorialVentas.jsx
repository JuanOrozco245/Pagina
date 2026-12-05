'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { clienteNavegador } from '@/lib/supabase';
import { useSesion } from './SesionAdmin';
import { CANALES, ESTADOS, METODOS, PERIODOS, fechaCorta, numero, pesos, rangoDe } from './utiles';
import styles from './admin.module.css';

export function EstadoVenta({ estado }) {
  const e = ESTADOS[estado] || { texto: estado, tono: 'info' };
  const clase = { disponible: styles.estadoDisponible, pocos: styles.estadoPocos, agotado: styles.estadoAgotado, info: styles.estadoInfo }[e.tono];
  return <span className={`${styles.estado} ${clase}`}>{e.texto}</span>;
}

// Calcula los números de una venta a partir de sus productos
function cifras(v) {
  const unidades = v.pedido_items.reduce((s, i) => s + i.cantidad, 0);
  const costo = v.pedido_items.reduce((s, i) => s + i.cantidad * (i.pedido_item_costos?.costo_unitario || 0), 0);
  const neto = v.subtotal - v.descuento;
  return { unidades, costo, neto, margen: neto - costo };
}

function descargar(nombre, filas) {
  const csv = '﻿' + filas.map((f) => f.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `${nombre}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
}

// Historial completo de ventas con filtros, totales y descargas para Excel.
export default function HistorialVentas() {
  const { puedeEditar } = useSesion();
  const params = useSearchParams();
  const router = useRouter();
  const [periodo, setPeriodo] = useState(params.get('periodo') || 'todo');
  const [estado, setEstado] = useState(params.get('estado') || '');
  const [tipo, setTipo] = useState(params.get('tipo') || 'reales');
  const [canal, setCanal] = useState('');
  const [metodo, setMetodo] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [ventas, setVentas] = useState(null);
  const [vendedores, setVendedores] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    clienteNavegador().rpc('nombres_equipo').then(({ data }) => setVendedores(Object.fromEntries((data || []).map((x) => [x.user_id, x.nombre]))));
  }, []);

  useEffect(() => {
    const { desde, hasta } = rangoDe(periodo);
    let q = clienteNavegador()
      .from('pedidos')
      .select('id, numero, estado, es_prueba, subtotal, descuento, envio, total, canal, metodo_pago, datos_contacto, creado_en, fecha_pago, fecha_entrega, transportadora, guia, notas, registrado_por, cliente_id, pedido_items(nombre, cantidad, precio_unitario, pedido_item_costos(costo_unitario))')
      .gte('creado_en', desde.toISOString())
      .lt('creado_en', hasta.toISOString())
      .order('creado_en', { ascending: false })
      .limit(1000);
    if (estado) q = q.eq('estado', estado);
    if (tipo === 'reales') q = q.eq('es_prueba', false);
    if (tipo === 'prueba') q = q.eq('es_prueba', true);
    setVentas(null);
    q.then(({ data, error: err }) => {
      if (err) setError('No se pudo cargar el historial. Revisa que el archivo 08 de Supabase se haya ejecutado.');
      else setVentas(data);
    });
    const u = new URLSearchParams();
    if (periodo !== 'todo') u.set('periodo', periodo);
    if (estado) u.set('estado', estado);
    if (tipo !== 'reales') u.set('tipo', tipo);
    router.replace(`/admin/ventas${u.toString() ? `?${u}` : ''}`, { scroll: false });
  }, [periodo, estado, tipo, router]);

  const filtradas = useMemo(() => {
    if (!ventas) return [];
    const q = busqueda.trim().toLowerCase().replace('#', '');
    return ventas.filter((v) => {
      if (canal && v.canal !== canal) return false;
      if (metodo && (v.metodo_pago || '') !== metodo) return false;
      if (!q) return true;
      const c = v.datos_contacto || {};
      return String(v.numero) === q || [c.nombre, c.telefono, c.correo, c.documento, c.ciudad, v.guia]
        .some((x) => (x || '').toLowerCase().includes(q)) || v.pedido_items.some((i) => i.nombre.toLowerCase().includes(q));
    });
  }, [ventas, busqueda, canal, metodo]);

  const exportarVentas = () => {
    const filas = [['Número', 'Fecha', 'Tipo', 'Estado', 'Canal', 'Método de pago', 'Cliente', 'Teléfono', 'Documento', 'Correo', 'Ciudad', 'Dirección',
      'Unidades', 'Subtotal', 'Descuento', 'Envío', 'Total', 'Costo', 'Margen', 'Fecha de pago', 'Fecha de entrega', 'Transportadora', 'Guía', 'Registrada por', 'Origen', 'Notas']];
    filtradas.forEach((v) => {
      const x = cifras(v); const c = v.datos_contacto || {};
      filas.push([v.numero, new Date(v.creado_en).toLocaleString('es-CO'), v.es_prueba ? 'Prueba' : 'Real', ESTADOS[v.estado]?.texto, CANALES[v.canal] || v.canal,
        METODOS[v.metodo_pago] || '', c.nombre, c.telefono, c.documento, c.correo, c.ciudad, c.direccion, x.unidades, v.subtotal, v.descuento, v.envio, v.total,
        x.costo, x.margen, v.fecha_pago ? new Date(v.fecha_pago).toLocaleString('es-CO') : '', v.fecha_entrega ? new Date(v.fecha_entrega).toLocaleString('es-CO') : '',
        v.transportadora, v.guia, vendedores[v.registrado_por] || '', v.cliente_id ? 'Tienda (cliente con cuenta)' : 'Panel', v.notas]);
    });
    descargar('ventas-zenit', filas);
  };

  const exportarDetalle = () => {
    const filas = [['Número', 'Fecha', 'Tipo', 'Estado', 'Cliente', 'Producto', 'Cantidad', 'Precio c/u', 'Costo c/u', 'Subtotal', 'Costo total', 'Margen']];
    filtradas.forEach((v) => v.pedido_items.forEach((i) => {
      const cu = i.pedido_item_costos?.costo_unitario || 0;
      filas.push([v.numero, new Date(v.creado_en).toLocaleString('es-CO'), v.es_prueba ? 'Prueba' : 'Real', ESTADOS[v.estado]?.texto, v.datos_contacto?.nombre,
        i.nombre, i.cantidad, i.precio_unitario, cu, i.cantidad * i.precio_unitario, i.cantidad * cu, i.cantidad * (i.precio_unitario - cu)]);
    }));
    descargar('ventas-detalle-zenit', filas);
  };

  if (error) return <p className={styles.error}>{error}</p>;

  return (
    <>
      <div className={styles.cabecera}>
        <div>
          <h1 className={styles.titulo}>Historial de ventas</h1>
          <p className={styles.suave}>Cada venta registrada, de cualquier canal.</p>
        </div>
        <div className={styles.accionesCabecera}>
          {filtradas.length > 0 && (
            <>
              <button type="button" className={styles.botonSecundario} onClick={exportarVentas}>Excel: ventas</button>
              <button type="button" className={styles.botonSecundario} onClick={exportarDetalle}>Excel: por producto</button>
            </>
          )}
          {puedeEditar && <Link href="/admin/ventas/nueva" className={styles.botonPrincipal}>+ Registrar venta</Link>}
        </div>
      </div>

      <div className={styles.filtros}>
        <div className={styles.chips} role="group" aria-label="Periodo">
          {Object.entries(PERIODOS).map(([k, t]) => (
            <button key={k} type="button" aria-pressed={periodo === k} onClick={() => setPeriodo(k)}>{t}</button>
          ))}
        </div>
        <div className={styles.chips} role="group" aria-label="Tipo">
          {[['reales', 'Reales'], ['prueba', 'De prueba'], ['todas', 'Todas']].map(([k, t]) => (
            <button key={k} type="button" aria-pressed={tipo === k} onClick={() => setTipo(k)}>{t}</button>
          ))}
        </div>
      </div>
      <div className={styles.filtrosSelects}>
        <input type="search" className={styles.buscador} placeholder="Buscar: número, cliente, teléfono, cédula, ciudad, guía o producto" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} aria-label="Buscar venta" />
        <select value={estado} onChange={(e) => setEstado(e.target.value)} aria-label="Estado" className={styles.selectFiltro}>
          <option value="">Todos los estados</option>
          {Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>{v.texto}</option>)}
        </select>
        <select value={canal} onChange={(e) => setCanal(e.target.value)} aria-label="Canal" className={styles.selectFiltro}>
          <option value="">Todos los canales</option>
          {Object.entries(CANALES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={metodo} onChange={(e) => setMetodo(e.target.value)} aria-label="Método de pago" className={styles.selectFiltro}>
          <option value="">Todos los pagos</option>
          {Object.entries(METODOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {!ventas ? <p className={styles.suave}>Cargando ventas…</p> : (
        <>
          <p className={styles.resumenLista}>{numero(filtradas.length)} {filtradas.length === 1 ? 'venta' : 'ventas'} en la lista</p>

          {filtradas.length === 0 ? (
            <div className={styles.vacio}>
              <p>No hay ventas con estos filtros.</p>
              {puedeEditar && <Link href="/admin/ventas/nueva" className={styles.botonSecundario}>Registrar una venta</Link>}
            </div>
          ) : (
            <div className={styles.tablaContenedor}>
              <table className={`${styles.tabla} ${styles.tablaVentas}`}>
                <thead>
                  <tr>
                    <th>Venta</th><th>Fecha</th><th>Cliente</th><th>Productos</th><th>Canal · pago</th>
                    <th className={styles.der}>Total</th><th className={styles.der}>Costo</th><th className={styles.der}>Margen</th><th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {filtradas.map((v) => {
                    const x = cifras(v); const c = v.datos_contacto || {};
                    return (
                      <tr key={v.id} onClick={() => router.push(`/admin/ventas/${v.id}`)}>
                        <td>
                          <Link href={`/admin/ventas/${v.id}`} onClick={(e) => e.stopPropagation()}>#{v.numero}</Link>
                          {v.es_prueba && <span className={`${styles.estado} ${styles.estadoPrueba}`}>Prueba</span>}
                          {v.cliente_id && <small className={styles.origen}>Tienda</small>}
                        </td>
                        <td>{fechaCorta(v.creado_en)}</td>
                        <td className={styles.celdaCliente}>
                          {c.nombre || <span className={styles.suave}>Sin nombre</span>}
                          {(c.ciudad || c.telefono) && <small>{[c.ciudad, c.telefono].filter(Boolean).join(' · ')}</small>}
                        </td>
                        <td className={styles.celdaProductos} title={v.pedido_items.map((i) => `${i.cantidad} × ${i.nombre}`).join('\n')}>
                          {v.pedido_items.map((i) => `${i.cantidad} × ${i.nombre}`).join(', ')}
                        </td>
                        <td>{CANALES[v.canal] || v.canal}{v.metodo_pago && <small>{METODOS[v.metodo_pago]}</small>}</td>
                        <td className={styles.der}>{pesos(v.total)}{(v.descuento > 0 || v.envio > 0) && <small>{v.descuento > 0 ? `−${pesos(v.descuento)} desc.` : ''}{v.descuento > 0 && v.envio > 0 ? ' · ' : ''}{v.envio > 0 ? `+${pesos(v.envio)} envío` : ''}</small>}</td>
                        <td className={styles.der}>{pesos(x.costo)}</td>
                        <td className={styles.der}>{pesos(x.margen)}{x.neto > 0 && <small>{Math.round((x.margen / x.neto) * 100)}%</small>}</td>
                        <td><EstadoVenta estado={v.estado} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}
