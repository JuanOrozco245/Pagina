'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { clienteNavegador } from '@/lib/supabase';
import { formatoPrecio } from '@/lib/formato';
import { useCuenta } from '../cuenta/CuentaProvider';
import { useCarrito } from './CarritoProvider';
import styles from './FinalizarCompra.module.css';

// Finalizar compra: el pedido queda "pendiente", las unidades se apartan del inventario al instante
// y el equipo lo ve en Panel → Ventas. El precio lo calcula la base de datos, no el navegador.
export default function FinalizarCompra({ alTerminar }) {
  const { usuario, perfil, nombre, abrirCuenta, recargarPerfil } = useCuenta();
  const { lineas, subtotal, hayProblemas, vaciar } = useCarrito();
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState({ nombre: '', telefono: '', ciudad: '', direccion: '', notas: '' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  // Llena los datos guardados del cliente
  useEffect(() => {
    if (!perfil) return;
    setDatos((d) => ({
      ...d,
      nombre: d.nombre || perfil.nombre || '',
      telefono: d.telefono || perfil.telefono || '',
      ciudad: d.ciudad || perfil.ciudad || '',
      direccion: d.direccion || perfil.direccion || '',
    }));
  }, [perfil]);

  const sinPrecio = lineas.some((l) => l.producto.precio == null);

  const empezar = () => {
    setError('');
    if (!usuario) { abrirCuenta('entrar'); return; }
    setAbierto(true);
  };

  const confirmar = async (e) => {
    e.preventDefault();
    if (datos.nombre.trim().length < 2) { setError('Escribe tu nombre.'); return; }
    if (datos.telefono.replace(/\D/g, '').length < 7) { setError('Escribe un teléfono o WhatsApp válido.'); return; }
    if (hayProblemas) { setError('Hay piezas agotadas o con menos unidades. Ajusta tu carrito para continuar.'); return; }
    setEnviando(true);
    setError('');
    const { data, error: err } = await clienteNavegador().rpc('crear_pedido_web', {
      p_items: lineas.map((l) => ({ slug: l.slug, cantidad: l.cantidad })),
      p_contacto: { nombre: datos.nombre, telefono: datos.telefono, ciudad: datos.ciudad, direccion: datos.direccion },
      p_notas: datos.notas,
    });
    setEnviando(false);
    if (err) {
      const m = err.message || '';
      setError(/agot|unidad|precio|pendientes|disponible|nombre|teléfono|carrito/i.test(m) ? m.replace(/^.*?ERROR:\s*/, '') : 'No pudimos crear tu pedido. Intenta de nuevo en un momento.');
      router.refresh(); // trae el inventario actualizado
      return;
    }
    alTerminar({ ...data, nombre: datos.nombre.trim().split(/\s+/)[0] || nombre });
    vaciar();
    recargarPerfil();
    router.refresh();
  };

  if (!abierto) {
    return (
      <div className={styles.inicio}>
        <button type="button" className="boton" onClick={empezar} disabled={sinPrecio || hayProblemas || !lineas.length}>
          Finalizar compra
        </button>
        {sinPrecio && <p className={styles.nota}>Algunas piezas aún no tienen precio. Escríbenos para cotizarlas.</p>}
        {!sinPrecio && hayProblemas && <p className={styles.nota}>Ajusta las piezas marcadas en rojo para continuar.</p>}
        {!sinPrecio && !hayProblemas && <p className={styles.nota}>{usuario ? 'Confirmas tus datos y listo.' : 'Te pediremos ingresar o crear tu cuenta.'}</p>}
      </div>
    );
  }

  const cambiar = (k) => (e) => { setError(''); setDatos({ ...datos, [k]: e.target.value }); };

  return (
    <form onSubmit={confirmar} className={styles.form} noValidate>
      <h3>Tus datos</h3>
      <label><span>Nombre</span><input autoComplete="name" value={datos.nombre} onChange={cambiar('nombre')} /></label>
      <label><span>Teléfono / WhatsApp</span><input type="tel" autoComplete="tel" inputMode="tel" value={datos.telefono} onChange={cambiar('telefono')} placeholder="300 123 4567" /></label>
      <label><span>Ciudad</span><input autoComplete="address-level2" value={datos.ciudad} onChange={cambiar('ciudad')} /></label>
      <label><span>Dirección de envío</span><input autoComplete="street-address" value={datos.direccion} onChange={cambiar('direccion')} /></label>
      <label><span>Notas (opcional)</span><textarea rows={2} value={datos.notas} onChange={cambiar('notas')} placeholder="Ejemplo: es para regalo" /></label>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <button className="boton" disabled={enviando}>{enviando ? 'Enviando pedido…' : `Confirmar pedido · ${formatoPrecio(subtotal)}`}</button>
      <p className={styles.nota}>El pago se coordina por WhatsApp. Tus piezas quedan apartadas al confirmar.</p>
      <button type="button" className={styles.volver} onClick={() => setAbierto(false)}>Volver</button>
    </form>
  );
}
