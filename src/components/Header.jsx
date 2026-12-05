'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Logo from './Logo';
import { useCarrito } from './carrito/CarritoProvider';
import { useCuenta } from './cuenta/CuentaProvider';
import sitio from '@/data/sitio.json';
import styles from './Header.module.css';

const MENU = [
  { texto: 'Inicio', enlace: '/' },
  { texto: 'Productos', enlace: '/productos' },
  { texto: 'Acerca de', enlace: '/nosotros' },
];

export default function Header() {
  const [abierto, setAbierto] = useState(false);
  const [desplazado, setDesplazado] = useState(false);
  const ruta = usePathname();
  const { cantidadTotal, abrir, ultimoAgregado } = useCarrito();
  const { usuario, nombre, abrirCuenta, listo } = useCuenta();
  const sobrePortada = ruta === '/' && !desplazado && !abierto;

  useEffect(() => setAbierto(false), [ruta]);

  useEffect(() => {
    const alDesplazar = () => setDesplazado(window.scrollY > 40);
    alDesplazar();
    window.addEventListener('scroll', alDesplazar, { passive: true });
    return () => window.removeEventListener('scroll', alDesplazar);
  }, []);

  useEffect(() => {
    document.body.style.overflow = abierto ? 'hidden' : '';
    const alPresionar = (e) => e.key === 'Escape' && setAbierto(false);
    window.addEventListener('keydown', alPresionar);
    return () => window.removeEventListener('keydown', alPresionar);
  }, [abierto]);

  // El panel /admin tiene su propia barra.
  if (ruta.startsWith('/admin')) return null;

  return (
    <>
      <header
        className={`${styles.header} ${sobrePortada ? styles.transparente : styles.solido} ${
          sobrePortada && sitio.portada.tema === 'claro' ? styles.sobreClaro : ''
        }`}
      >
        <div className={styles.fila}>
          <button
            className={styles.hamburguesa}
            onClick={() => setAbierto(true)}
            aria-label="Abrir menú"
            aria-expanded={abierto}
            aria-controls="menu-movil"
          >
            <span /><span /><span />
          </button>

          <nav className={styles.nav} aria-label="Principal">
            {MENU.map((item) => (
              <Link key={item.enlace} href={item.enlace} className={ruta === item.enlace ? styles.activo : undefined}>
                {item.texto}
              </Link>
            ))}
          </nav>

          <Link href="/" className={styles.logo} aria-label="Zenit, inicio">
            <Logo soloMonograma={!sobrePortada} />
          </Link>

          <div className={styles.acciones}>
            <Link href="/nosotros#contacto" className={styles.textoAccion}>Contacto</Link>
            <button
              type="button"
              onClick={abrir}
              aria-label={`Abrir carrito, ${cantidadTotal} ${cantidadTotal === 1 ? 'producto' : 'productos'}`}
              className={styles.carrito}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 8h12l-1 12H7L6 8z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                <path d="M9 8V6.5a3 3 0 0 1 6 0V8" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
              {cantidadTotal > 0 && (
                <span key={ultimoAgregado?.momento || 0} className={styles.numero}>{cantidadTotal > 99 ? '99+' : cantidadTotal}</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => abrirCuenta(usuario ? 'cuenta' : 'entrar')}
              className={`${styles.cuenta} ${usuario ? styles.conSesion : ''} ${listo ? '' : styles.cargando}`}
              aria-label={usuario ? `Mi cuenta, ${nombre}` : 'Ingresar'}
            >
              {usuario ? (
                <span className={styles.nombreUsuario}>{nombre}</span>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="8.5" r="3.6" fill="none" stroke="currentColor" strokeWidth="1.3" />
                    <path d="M4.8 20c.9-3.6 3.8-5.6 7.2-5.6s6.3 2 7.2 5.6" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                  </svg>
                  <span className={styles.textoIngresar}>Ingresar</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <div id="menu-movil" className={`${styles.panel} ${abierto ? styles.panelAbierto : ''}`} aria-hidden={!abierto}>
        <div className={styles.panelFondo} onClick={() => setAbierto(false)} />
        <div className={styles.panelContenido} role="dialog" aria-label="Menú">
          <div className={styles.panelCabecera}>
            <Logo />
            <button onClick={() => setAbierto(false)} aria-label="Cerrar menú" className={styles.cerrar}>×</button>
          </div>
          <nav className={styles.panelNav} aria-label="Menú móvil">
            {MENU.map((item) => (
              <Link key={item.enlace} href={item.enlace} tabIndex={abierto ? 0 : -1}>{item.texto}</Link>
            ))}
            <Link href="/nosotros#contacto" tabIndex={abierto ? 0 : -1}>Contacto</Link>
            <button type="button" className={styles.panelCuenta} onClick={() => { setAbierto(false); abrirCuenta(usuario ? 'cuenta' : 'entrar'); }} tabIndex={abierto ? 0 : -1}>
              {usuario ? `Mi cuenta · ${nombre}` : 'Ingresar'}
            </button>
          </nav>
        </div>
      </div>
    </>
  );
}
