'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { clienteNavegador } from '@/lib/supabase';
import sitio from '@/data/sitio.json';
import { useCuenta } from './CuentaProvider';
import CampoClave from './CampoClave';
import styles from './PanelCuenta.module.css';

const ESTADOS = {
  pendiente: 'Pendiente de pago',
  pagado: 'Pagado',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};
const pesos = (n) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n || 0);
const correoValido = (c) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.trim());

// Panel lateral de la tienda: iniciar sesión, crear cuenta, recuperar contraseña y "Mi cuenta".
export default function PanelCuenta() {
  const { panel, cerrarCuenta, abrirCuenta, usuario, perfil, nombre, esEquipo, salir } = useCuenta();
  const { abierto, vista: vistaPedida } = panel;
  const [vista, setVista] = useState('entrar');
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [nombreNuevo, setNombreNuevo] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [pedidos, setPedidos] = useState(null);
  const primerCampo = useRef(null);

  // Vista que se muestra: si ya hay sesión, siempre "Mi cuenta"
  useEffect(() => {
    if (!abierto) return;
    setError('');
    setVista(usuario ? 'cuenta' : vistaPedida === 'cuenta' ? 'entrar' : vistaPedida);
  }, [abierto, vistaPedida, usuario]);

  useEffect(() => {
    if (!abierto) return;
    const alPresionar = (e) => e.key === 'Escape' && cerrarCuenta();
    window.addEventListener('keydown', alPresionar);
    document.body.style.overflow = 'hidden';
    const t = setTimeout(() => primerCampo.current?.focus(), 350);
    return () => { window.removeEventListener('keydown', alPresionar); document.body.style.overflow = ''; clearTimeout(t); };
  }, [abierto, cerrarCuenta, vista]);

  // Mis pedidos (cada cliente solo puede ver los suyos: lo garantiza la base de datos)
  useEffect(() => {
    if (!abierto || !usuario) return;
    setPedidos(null);
    clienteNavegador()
      .from('pedidos')
      .select('id, numero, estado, total, creado_en, pedido_items(nombre, cantidad)')
      .eq('cliente_id', usuario.id)
      .order('creado_en', { ascending: false })
      .limit(10)
      .then(({ data }) => setPedidos(data || []));
  }, [abierto, usuario]);

  const ir = (v) => { setError(''); setClave(''); setVista(v); };
  const sb = () => clienteNavegador();

  const entrar = async (e) => {
    e.preventDefault();
    if (!correoValido(correo)) { setError('Escribe un correo válido.'); return; }
    if (!clave) { setError('Escribe tu contraseña.'); return; }
    setEnviando(true); setError('');
    const { error: err } = await sb().auth.signInWithPassword({ email: correo.trim(), password: clave });
    setEnviando(false);
    if (err) {
      setError(err.message.toLowerCase().includes('confirm')
        ? 'Aún no has confirmado tu correo. Revisa tu bandeja de entrada.'
        : 'Correo o contraseña incorrectos.');
      return;
    }
    setClave('');
  };

  const registrar = async (e) => {
    e.preventDefault();
    if (nombreNuevo.trim().length < 2) { setError('Escribe tu nombre.'); return; }
    if (!correoValido(correo)) { setError('Escribe un correo válido.'); return; }
    if (clave.length < 8) { setError('La contraseña debe tener al menos 8 caracteres.'); return; }
    setEnviando(true); setError('');
    const { data, error: err } = await sb().auth.signUp({
      email: correo.trim(),
      password: clave,
      options: { data: { nombre: nombreNuevo.trim() }, emailRedirectTo: window.location.origin },
    });
    setEnviando(false);
    if (err) {
      const m = `${err.code || ''} ${err.message || ''}`.toLowerCase();
      setError(
        m.includes('rate') ? 'Se hicieron demasiados intentos. Espera unos minutos e intenta de nuevo.'
          : m.includes('already') || m.includes('registered') ? 'Ese correo ya tiene una cuenta. Ingresa o recupera tu contraseña.'
          : m.includes('password') || m.includes('weak') ? 'Esa contraseña es muy débil. Usa una más larga, con letras y números.'
          : m.includes('invalid') ? 'No pudimos usar ese correo. Revisa que esté bien escrito.'
          : m.includes('signup') && m.includes('disabled') ? 'El registro está desactivado en este momento.'
          : 'No pudimos crear la cuenta. Intenta de nuevo en unos minutos.',
      );
      return;
    }
    setClave('');
    if (!data.session) ir('confirmar');
  };

  const recuperar = async (e) => {
    e.preventDefault();
    if (!correoValido(correo)) { setError('Escribe un correo válido.'); return; }
    setEnviando(true); setError('');
    await sb().auth.resetPasswordForEmail(correo.trim(), { redirectTo: `${window.location.origin}/cuenta/nueva-clave` });
    setEnviando(false);
    ir('enviado'); // Por seguridad no decimos si el correo existe o no
  };

  const conGoogle = async () => {
    setError('');
    const { error: err } = await sb().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.href.split('#')[0] } });
    if (err) setError('No se pudo abrir Google. Intenta de nuevo.');
  };

  const Google = () => sitio.loginGoogle ? (
    <>
      <button type="button" className={styles.google} onClick={conGoogle}>
        <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
        Continuar con Google
      </button>
      <div className={styles.separador}><span>o con tu correo</span></div>
    </>
  ) : null;

  const tab = abierto ? 0 : -1;

  return (
    <div className={`${styles.capa} ${abierto ? styles.abierta : ''}`} aria-hidden={!abierto}>
      <div className={styles.fondo} onClick={cerrarCuenta} />
      <aside className={styles.panel} role="dialog" aria-modal="true" aria-labelledby="titulo-cuenta">
        <header className={styles.cabecera}>
          <h2 id="titulo-cuenta">{vista === 'cuenta' ? 'Mi cuenta' : vista === 'registro' ? 'Crear cuenta' : vista === 'recuperar' || vista === 'enviado' ? 'Recuperar contraseña' : 'Ingresar'}</h2>
          <button onClick={cerrarCuenta} className={styles.cerrar} aria-label="Cerrar" tabIndex={tab}>×</button>
        </header>

        <div className={styles.cuerpo}>

          {vista === 'entrar' && (
            <>
              <Google />
              <form onSubmit={entrar} className={styles.form} noValidate>
                <label className={styles.campo}>
                  <span>Correo</span>
                  <input ref={primerCampo} type="email" autoComplete="email" inputMode="email" value={correo} tabIndex={tab}
                    onChange={(e) => { setCorreo(e.target.value); setError(''); }} />
                </label>
                <label className={styles.campo}>
                  <span>Contraseña</span>
                  <CampoClave value={clave} onChange={(e) => { setClave(e.target.value); setError(''); }} />
                </label>
                <button type="button" className={styles.enlace} onClick={() => ir('recuperar')} tabIndex={tab}>¿Olvidaste tu contraseña?</button>
                {error && <p className={styles.error} role="alert">{error}</p>}
                <button className="boton" disabled={enviando} tabIndex={tab}>{enviando ? 'Ingresando…' : 'Ingresar'}</button>
              </form>
              <p className={styles.cambio}>¿Primera vez en Zenit? <button type="button" onClick={() => ir('registro')} tabIndex={tab}>Crea tu cuenta</button></p>
            </>
          )}

          {vista === 'registro' && (
            <>
              <Google />
              <form onSubmit={registrar} className={styles.form} noValidate>
                <label className={styles.campo}>
                  <span>Nombre</span>
                  <input ref={primerCampo} autoComplete="name" value={nombreNuevo} tabIndex={tab} onChange={(e) => { setNombreNuevo(e.target.value); setError(''); }} />
                </label>
                <label className={styles.campo}>
                  <span>Correo</span>
                  <input type="email" autoComplete="email" inputMode="email" value={correo} tabIndex={tab} onChange={(e) => { setCorreo(e.target.value); setError(''); }} />
                </label>
                <label className={styles.campo}>
                  <span>Contraseña</span>
                  <CampoClave value={clave} autoComplete="new-password" onChange={(e) => { setClave(e.target.value); setError(''); }} />
                  <small className={clave.length >= 8 ? styles.ayudaOk : undefined}>Mínimo 8 caracteres{clave.length >= 8 ? ' ✓' : ''}</small>
                </label>
                {error && <p className={styles.error} role="alert">{error}</p>}
                <button className="boton" disabled={enviando} tabIndex={tab}>{enviando ? 'Creando cuenta…' : 'Crear cuenta'}</button>
              </form>
              <p className={styles.cambio}>¿Ya tienes cuenta? <button type="button" onClick={() => ir('entrar')} tabIndex={tab}>Ingresa</button></p>
            </>
          )}

          {vista === 'recuperar' && (
            <>
              <p className={styles.ayuda}>Te enviaremos un enlace para crear una contraseña nueva.</p>
              <form onSubmit={recuperar} className={styles.form} noValidate>
                <label className={styles.campo}>
                  <span>Correo</span>
                  <input ref={primerCampo} type="email" autoComplete="email" inputMode="email" value={correo} tabIndex={tab} onChange={(e) => { setCorreo(e.target.value); setError(''); }} />
                </label>
                {error && <p className={styles.error} role="alert">{error}</p>}
                <button className="boton" disabled={enviando} tabIndex={tab}>{enviando ? 'Enviando…' : 'Enviar enlace'}</button>
              </form>
              <p className={styles.cambio}><button type="button" onClick={() => ir('entrar')} tabIndex={tab}>← Volver a ingresar</button></p>
            </>
          )}

          {vista === 'enviado' && (
            <div className={styles.aviso}>
              <h3>Revisa tu correo</h3>
              <p>Si <strong>{correo.trim()}</strong> tiene una cuenta en Zenit, en unos minutos le llegará un enlace para crear una contraseña nueva. Revisa también la carpeta de spam.</p>
              <button type="button" className="boton boton--claro" onClick={() => ir('entrar')} tabIndex={tab}>Volver a ingresar</button>
            </div>
          )}

          {vista === 'confirmar' && (
            <div className={styles.aviso}>
              <h3>Confirma tu correo</h3>
              <p>Te enviamos un correo a <strong>{correo.trim()}</strong>. Abre el enlace para activar tu cuenta y luego ingresa.</p>
              <button type="button" className="boton boton--claro" onClick={() => ir('entrar')} tabIndex={tab}>Ir a ingresar</button>
            </div>
          )}

          {vista === 'cuenta' && usuario && (
            <>
              <div className={styles.saludo}>
                <span className={styles.inicial} aria-hidden="true">{nombre.charAt(0)}</span>
                <div>
                  <p>Hola, <strong>{nombre}</strong></p>
                  <small>{usuario.email}</small>
                </div>
              </div>

              {esEquipo && (
                <Link href="/admin" className="boton" tabIndex={tab}>Panel</Link>
              )}

              <h3 className={styles.subtitulo}>Mis pedidos</h3>
              {!pedidos ? <p className={styles.suave}>Cargando…</p> : pedidos.length === 0 ? (
                <div className={styles.sinPedidos}>
                  <p>Aún no tienes pedidos.</p>
                  <Link href="/productos" className="boton boton--claro" tabIndex={tab}>Ver productos</Link>
                </div>
              ) : (
                <ul className={styles.pedidos}>
                  {pedidos.map((p) => (
                    <li key={p.id}>
                      <div className={styles.pedidoFila}>
                        <strong>Pedido #{p.numero}</strong>
                        <span className={`${styles.estado} ${styles['estado_' + p.estado]}`}>{ESTADOS[p.estado]}</span>
                      </div>
                      <div className={styles.pedidoFila}>
                        <span className={styles.suave}>{new Date(p.creado_en).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                        <span>{pesos(p.total)}</span>
                      </div>
                      <p className={styles.suave}>{p.pedido_items.map((i) => `${i.cantidad} × ${i.nombre}`).join(' · ')}</p>
                    </li>
                  ))}
                </ul>
              )}

              <button type="button" className={styles.salir} onClick={salir} tabIndex={tab}>Cerrar sesión</button>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
