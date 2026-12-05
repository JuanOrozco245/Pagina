'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clienteNavegador, hayBaseDeDatos } from '@/lib/supabase';
import CampoClave from '@/components/cuenta/CampoClave';
import styles from './admin.module.css';

// Controla quién entra al panel: pide correo y contraseña y revisa el cargo (admin, editor o consulta).
const SesionContexto = createContext(null);
export const useSesion = () => useContext(SesionContexto);

const NOMBRES_ROL = { admin: 'Administrador', editor: 'Editor', consulta: 'Consulta' };

export default function SesionAdmin({ children }) {
  const [estado, setEstado] = useState('cargando'); // cargando | fuera | sinAcceso | dentro
  const [usuario, setUsuario] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const ruta = usePathname();

  useEffect(() => {
    if (!hayBaseDeDatos) { setEstado('sinConfig'); return; }
    const sb = clienteNavegador();

    const revisar = async (sesion) => {
      if (!sesion) { setUsuario(null); setPerfil(null); setEstado('fuera'); return; }
      setUsuario(sesion.user);
      const { data } = await sb.from('perfiles_equipo').select('nombre, rol, activo').eq('user_id', sesion.user.id).maybeSingle();
      if (!data || !data.activo) { setPerfil(null); setEstado('sinAcceso'); return; }
      setPerfil(data);
      setEstado('dentro');
    };

    sb.auth.getSession().then(({ data }) => revisar(data.session));
    const { data: escucha } = sb.auth.onAuthStateChange((evento, sesion) => {
      // setTimeout: Supabase recomienda no hacer consultas dentro de este aviso directamente.
      if (evento === 'SIGNED_IN' || evento === 'SIGNED_OUT') setTimeout(() => revisar(sesion), 0);
    });
    return () => escucha.subscription.unsubscribe();
  }, []);

  const salir = () => clienteNavegador().auth.signOut();

  // La pantalla de nueva contraseña funciona por su cuenta (se abre desde el enlace del correo).
  if (ruta === '/admin/nueva-clave') return children;

  if (estado === 'sinConfig') {
    return (
      <Centro>
        <h1 className={styles.tituloCentro}>Falta conectar Supabase</h1>
        <p className={styles.textoCentro}>
          No encuentro el archivo <code>.env.local</code> con la dirección y la llave pública del proyecto.
          Después de crearlo, detén la página (Ctrl + C) y vuelve a correr <code>npm run dev</code>.
        </p>
      </Centro>
    );
  }
  if (estado === 'cargando') return <Centro><p className={styles.textoCentro}>Cargando…</p></Centro>;
  if (estado === 'fuera') return <Ingresar />;
  if (estado === 'sinAcceso') {
    return (
      <Centro>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/imagenes/marca/zenit-z.png" alt="" width="64" height="56" className={styles.logoIngreso} />
        <h1 className={styles.tituloCentro}>Acceso pendiente</h1>
        <p className={styles.textoCentro}>
          Tu sesión está iniciada como <strong>{usuario?.email}</strong>, pero esta cuenta todavía no tiene un cargo asignado en el equipo de Zenit.
        </p>
        <p className={styles.textoCentro}>Cuando el administrador te asigne un cargo, vuelve a entrar.</p>
        <button className={styles.botonSecundario} onClick={salir}>Cerrar sesión</button>
      </Centro>
    );
  }

  const puedeEditar = perfil.rol === 'admin' || perfil.rol === 'editor';
  const esAdmin = perfil.rol === 'admin';
  const enlaces = [
    { href: '/admin', texto: 'Inicio', activo: ruta === '/admin' },
    { href: '/admin/ventas', texto: 'Ventas', activo: ruta.startsWith('/admin/ventas') },
    { href: '/admin/productos', texto: 'Productos', activo: ruta.startsWith('/admin/producto') },
    ...(esAdmin ? [{ href: '/admin/equipo', texto: 'Equipo', activo: ruta.startsWith('/admin/equipo') }] : []),
  ];

  return (
    <SesionContexto.Provider value={{ usuario, perfil, puedeEditar, esAdmin }}>
      <div className={styles.panel}>
        <header className={styles.barra}>
          <Link href="/admin" className={styles.marca}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/imagenes/marca/zenit-z.png" alt="" width="36" height="31" />
            <span>Panel Zenit</span>
          </Link>
          <nav className={styles.navAdmin}>
            {enlaces.map((e) => (
              <Link key={e.href} href={e.href} className={e.activo ? styles.navActivo : undefined}>{e.texto}</Link>
            ))}
            <a href="/" target="_blank" rel="noreferrer">Ver tienda ↗</a>
          </nav>
          <div className={styles.quien}>
            <span>{perfil.nombre} · {NOMBRES_ROL[perfil.rol]}</span>
            <button className={styles.enlaceBoton} onClick={salir}>Salir</button>
          </div>
        </header>
        <div className={styles.contenido}>{children}</div>
      </div>
    </SesionContexto.Provider>
  );
}

function Centro({ children }) {
  return <div className={styles.centro}><div className={styles.tarjetaCentro}>{children}</div></div>;
}

function Ingresar() {
  const [vista, setVista] = useState('entrar'); // entrar | recuperar | enviado
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const ir = (v) => { setError(''); setVista(v); };

  const entrar = async (e) => {
    e.preventDefault();
    if (!correo.trim() || !clave) { setError('Escribe tu correo y tu contraseña.'); return; }
    setEnviando(true);
    setError('');
    const { error: err } = await clienteNavegador().auth.signInWithPassword({ email: correo.trim(), password: clave });
    setEnviando(false);
    if (err) setError(err.message.includes('Invalid') ? 'Correo o contraseña incorrectos.' : 'No se pudo entrar. Intenta de nuevo.');
  };

  const enviarEnlace = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(correo.trim())) { setError('Escribe un correo válido.'); return; }
    setEnviando(true);
    setError('');
    const { error: err } = await clienteNavegador().auth.resetPasswordForEmail(correo.trim(), {
      redirectTo: `${window.location.origin}/cuenta/nueva-clave`,
    });
    setEnviando(false);
    if (err) setError('No pudimos enviar el correo en este momento. Intenta de nuevo en unos minutos.');
    else setVista('enviado');
  };

  if (vista === 'recuperar') {
    return (
      <Centro>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/imagenes/marca/zenit-z.png" alt="" width="64" height="56" className={styles.logoIngreso} />
        <h1 className={styles.tituloCentro}>Recuperar contraseña</h1>
        <p className={styles.textoCentro}>Escribe el correo de tu usuario y te enviaremos un enlace para crear una contraseña nueva.</p>
        <form onSubmit={enviarEnlace} className={styles.formIngreso}>
          <label className={styles.campo}>
            <span>Correo</span>
            <input type="email" autoComplete="email" autoFocus value={correo} onChange={(e) => { setCorreo(e.target.value); setError(''); }} />
          </label>
          {error && <p className={styles.error}>{error}</p>}
          <button className={styles.botonPrincipal} disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar enlace'}</button>
        </form>
        <button type="button" className={styles.enlaceSuave} onClick={() => ir('entrar')}>← Volver a iniciar sesión</button>
      </Centro>
    );
  }

  if (vista === 'enviado') {
    return (
      <Centro>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/imagenes/marca/zenit-z.png" alt="" width="64" height="56" className={styles.logoIngreso} />
        <h1 className={styles.tituloCentro}>Revisa tu correo</h1>
        <p className={styles.textoCentro}>
          Si <strong>{correo.trim()}</strong> tiene un usuario, en unos minutos le llegará un enlace para crear una contraseña nueva.
          Si no lo ves, revisa la carpeta de spam.
        </p>
        <button type="button" className={styles.botonSecundario} onClick={() => ir('entrar')}>Volver a iniciar sesión</button>
      </Centro>
    );
  }

  return (
    <Centro>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/imagenes/marca/zenit-z.png" alt="" width="64" height="56" className={styles.logoIngreso} />
      <h1 className={styles.tituloCentro}>Panel Zenit</h1>
      <p className={styles.textoCentro}>Inicia sesión con tu usuario del equipo.</p>
      <form onSubmit={entrar} className={styles.formIngreso}>
        <label className={styles.campo}>
          <span>Correo</span>
          <input type="email" autoComplete="email" value={correo} onChange={(e) => { setCorreo(e.target.value); setError(''); }} />
        </label>
        <label className={styles.campo}>
          <span className={styles.etiquetaConEnlace}>
            Contraseña
            <button type="button" className={styles.enlaceSuave} onClick={() => ir('recuperar')}>¿La olvidaste?</button>
          </span>
          <CampoClave value={clave} onChange={(e) => { setClave(e.target.value); setError(''); }} />
        </label>
        {error && <p className={styles.error}>{error}</p>}
        <button className={styles.botonPrincipal} disabled={enviando}>{enviando ? 'Entrando…' : 'Iniciar sesión'}</button>
      </form>
    </Centro>
  );
}
