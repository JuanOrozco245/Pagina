'use client';

import { useEffect, useState } from 'react';
import { clienteNavegador } from '@/lib/supabase';
import CampoClave from '@/components/cuenta/CampoClave';
import styles from './admin.module.css';

// Pantalla para crear una contraseña nueva después de abrir el enlace que llega al correo.
export default function NuevaClave() {
  const [estado, setEstado] = useState('cargando'); // cargando | lista | vencido | hecho
  const [clave, setClave] = useState('');
  const [repetir, setRepetir] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const vencido = window.location.hash.includes('error');
    const sb = clienteNavegador();
    const revisar = async () => {
      const { data } = await sb.auth.getSession();
      setEstado(data.session ? 'lista' : vencido ? 'vencido' : 'vencido');
    };
    const { data: escucha } = sb.auth.onAuthStateChange((evento) => {
      if (evento === 'PASSWORD_RECOVERY' || evento === 'SIGNED_IN') setTimeout(() => setEstado('lista'), 0);
    });
    const t = setTimeout(revisar, 800);
    return () => { clearTimeout(t); escucha.subscription.unsubscribe(); };
  }, []);

  const guardar = async (e) => {
    e.preventDefault();
    if (clave.length < 8) { setError('La contraseña debe tener al menos 8 caracteres.'); return; }
    if (clave !== repetir) { setError('Las dos contraseñas no son iguales.'); return; }
    setEnviando(true);
    setError('');
    const { error: err } = await clienteNavegador().auth.updateUser({ password: clave });
    setEnviando(false);
    if (err) {
      setError(err.message.includes('different') ? 'Usa una contraseña distinta a la anterior.' : 'No se pudo guardar. Pide un enlace nuevo e intenta otra vez.');
      return;
    }
    window.history.replaceState(null, '', window.location.pathname);
    setEstado('hecho');
  };

  return (
    <div className={styles.centro}>
      <div className={styles.tarjetaCentro}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/imagenes/marca/zenit-z.png" alt="" width="64" height="56" className={styles.logoIngreso} />
        {estado === 'cargando' && <p className={styles.textoCentro}>Cargando…</p>}
        {estado === 'vencido' && (
          <>
            <h1 className={styles.tituloCentro}>El enlace ya no sirve</h1>
            <p className={styles.textoCentro}>Venció o ya se usó. Pide uno nuevo en Ingresar → “¿Olvidaste tu contraseña?”.</p>
            <a href="/" className={styles.botonPrincipal}>Volver a la tienda</a>
          </>
        )}
        {estado === 'lista' && (
          <>
            <h1 className={styles.tituloCentro}>Nueva contraseña</h1>
            <p className={styles.textoCentro}>Escribe tu nueva contraseña dos veces.</p>
            <form onSubmit={guardar} className={styles.formIngreso}>
              <label className={styles.campo}>
                <span>Nueva contraseña</span>
                <CampoClave autoComplete="new-password" value={clave} onChange={(e) => { setClave(e.target.value); setError(''); }} />
              </label>
              <label className={styles.campo}>
                <span>Repítela</span>
                <CampoClave autoComplete="new-password" value={repetir} onChange={(e) => { setRepetir(e.target.value); setError(''); }} />
              </label>
              {error && <p className={styles.error}>{error}</p>}
              <button className={styles.botonPrincipal} disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar contraseña'}</button>
            </form>
          </>
        )}
        {estado === 'hecho' && (
          <>
            <h1 className={styles.tituloCentro}>Listo</h1>
            <p className={styles.textoCentro}>Tu contraseña quedó cambiada y ya tienes la sesión iniciada.</p>
            <a href="/" className={styles.botonPrincipal}>Ir a la tienda</a>
          </>
        )}
      </div>
    </div>
  );
}
