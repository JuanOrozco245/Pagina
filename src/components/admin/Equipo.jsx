'use client';

import { useCallback, useEffect, useState } from 'react';
import { clienteNavegador } from '@/lib/supabase';
import { useSesion } from './SesionAdmin';
import styles from './admin.module.css';

const ROLES = [
  { valor: 'admin', nombre: 'Administrador', ayuda: 'Todo: productos, borrar, equipo' },
  { valor: 'editor', nombre: 'Editor', ayuda: 'Crea y edita productos, fotos e inventario' },
  { valor: 'consulta', nombre: 'Consulta', ayuda: 'Solo mira, no cambia nada' },
];

// Personas del equipo y su cargo. Solo lo ve el administrador.
export default function Equipo() {
  const { esAdmin, usuario } = useSesion();
  const [equipo, setEquipo] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const [nuevo, setNuevo] = useState({ correo: '', nombre: '', rol: 'editor' });
  const [enviando, setEnviando] = useState(false);
  const sb = clienteNavegador();

  const cargar = useCallback(async () => {
    const { data, error } = await sb.rpc('listar_equipo');
    if (error) setMensaje({ tipo: 'error', texto: 'No se pudo cargar el equipo.' });
    else setEquipo(data);
  }, [sb]);

  useEffect(() => { if (esAdmin) cargar(); }, [esAdmin, cargar]);

  if (!esAdmin) return <p className={styles.error}>Solo el administrador puede ver esta sección.</p>;

  const agregar = async (e) => {
    e.preventDefault();
    if (!nuevo.correo.trim()) { setMensaje({ tipo: 'error', texto: 'Escribe el correo de la persona.' }); return; }
    setEnviando(true);
    setMensaje(null);
    const { error } = await sb.rpc('asignar_equipo', { p_correo: nuevo.correo, p_nombre: nuevo.nombre, p_rol: nuevo.rol });
    setEnviando(false);
    if (error) {
      setMensaje({ tipo: 'error', texto: error.message.includes('No existe') ? 'No hay un usuario con ese correo. Primero créalo en Supabase (mira los pasos de abajo).' : 'No se pudo agregar. Intenta de nuevo.' });
      return;
    }
    setNuevo({ correo: '', nombre: '', rol: 'editor' });
    setMensaje({ tipo: 'ok', texto: 'Listo. Ya puede entrar al panel con su correo y contraseña.' });
    cargar();
  };

  const actualizar = async (persona, cambios) => {
    setMensaje(null);
    const { error } = await sb.from('perfiles_equipo').update(cambios).eq('user_id', persona.user_id);
    if (error) setMensaje({ tipo: 'error', texto: error.message.includes('propio') ? 'No puedes quitarte tu propio acceso de administrador.' : 'No se pudo guardar el cambio.' });
    cargar();
  };

  return (
    <>
      <div className={styles.cabecera}>
        <div>
          <h1 className={styles.titulo}>Equipo</h1>
          <p className={styles.suave}>Quién puede entrar al panel y qué puede hacer.</p>
        </div>
      </div>

      {mensaje && <p className={mensaje.tipo === 'ok' ? styles.ok : styles.error} role="status">{mensaje.texto}</p>}

      <ul className={styles.lista}>
        {!equipo && <li className={styles.suave}>Cargando…</li>}
        {equipo?.map((p) => {
          const soyYo = p.user_id === usuario.id;
          return (
            <li key={p.user_id} className={`${styles.fila} ${styles.filaEquipo}`}>
              <div className={styles.datos}>
                <span className={styles.nombre}>{p.nombre}{soyYo && ' (tú)'}</span>
                <span className={styles.suave}>{p.correo}</span>
              </div>
              <select
                value={p.rol}
                disabled={soyYo}
                onChange={(e) => actualizar(p, { rol: e.target.value })}
                aria-label={`Cargo de ${p.nombre}`}
              >
                {ROLES.map((r) => <option key={r.valor} value={r.valor}>{r.nombre}</option>)}
              </select>
              <span className={`${styles.estado} ${p.activo ? styles.estadoDisponible : styles.estadoAgotado}`}>
                {p.activo ? 'Activo' : 'Sin acceso'}
              </span>
              {!soyYo && (
                <button type="button" className={styles.botonSecundario} onClick={() => actualizar(p, { activo: !p.activo })}>
                  {p.activo ? 'Quitar acceso' : 'Devolver acceso'}
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <section className={styles.bloque}>
        <h2 className={styles.subtitulo}>Agregar a alguien</h2>
        <ol className={styles.pasos}>
          <li>En Supabase entra a <strong>Authentication → Users → Add user → Create new user</strong>. Escribe su correo y una contraseña temporal, y marca <strong>Auto Confirm User</strong>.</li>
          <li>Escribe aquí su correo, su nombre y elige su cargo.</li>
          <li>Pásale su correo y la contraseña en persona o por un medio privado.</li>
        </ol>
        <form onSubmit={agregar} className={styles.formEquipo}>
          <label className={styles.campo}>
            <span>Correo</span>
            <input type="email" value={nuevo.correo} onChange={(e) => setNuevo({ ...nuevo, correo: e.target.value })} placeholder="persona@correo.com" />
          </label>
          <label className={styles.campo}>
            <span>Nombre</span>
            <input value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} placeholder="Laura" />
          </label>
          <label className={styles.campo}>
            <span>Cargo</span>
            <select value={nuevo.rol} onChange={(e) => setNuevo({ ...nuevo, rol: e.target.value })}>
              {ROLES.map((r) => <option key={r.valor} value={r.valor}>{r.nombre} · {r.ayuda}</option>)}
            </select>
          </label>
          <button className={styles.botonPrincipal} disabled={enviando}>{enviando ? 'Agregando…' : 'Agregar al equipo'}</button>
        </form>
      </section>
    </>
  );
}
