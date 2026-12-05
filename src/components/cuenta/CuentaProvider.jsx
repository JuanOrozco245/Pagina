'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { clienteNavegador, hayBaseDeDatos } from '@/lib/supabase';
import PanelCuenta from './PanelCuenta';

// Sabe quién inició sesión en la tienda (cliente o alguien del equipo) y abre el panel de cuenta.
const CuentaContexto = createContext(null);
export const useCuenta = () => useContext(CuentaContexto);

export function primerNombre(perfil, usuario) {
  const n = (perfil?.nombre || usuario?.email?.split('@')[0] || '').trim();
  const p = n.split(/\s+/)[0] || '';
  return p ? p.charAt(0).toUpperCase() + p.slice(1) : '';
}

export default function CuentaProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [listo, setListo] = useState(false);
  const [panel, setPanel] = useState({ abierto: false, vista: 'entrar', mensaje: '' });
  const ruta = usePathname();

  const cargarPerfil = useCallback(async (sesion) => {
    if (!sesion) { setUsuario(null); setPerfil(null); setListo(true); return; }
    setUsuario(sesion.user);
    const sb = clienteNavegador();
    const { data, error } = await sb.rpc('mi_perfil');
    if (!error && data) {
      setPerfil(data);
    } else {
      // Respaldo: revisa directamente si la persona es del equipo (cada quien puede leer su propio perfil)
      const { data: eq } = await sb.from('perfiles_equipo').select('nombre, rol, activo').eq('user_id', sesion.user.id).maybeSingle();
      setPerfil(eq?.activo ? { nombre: eq.nombre, equipo: true, rol: eq.rol } : { nombre: sesion.user.user_metadata?.nombre || null, equipo: false });
    }
    setListo(true);
  }, []);

  useEffect(() => {
    if (!hayBaseDeDatos) { setListo(true); return; }
    const sb = clienteNavegador();
    sb.auth.getSession().then(({ data }) => cargarPerfil(data.session));
    const { data: escucha } = sb.auth.onAuthStateChange((evento, sesion) => {
      if (['SIGNED_IN', 'SIGNED_OUT', 'USER_UPDATED'].includes(evento)) setTimeout(() => cargarPerfil(sesion), 0);
    });
    return () => escucha.subscription.unsubscribe();
  }, [cargarPerfil]);

  useEffect(() => { setPanel((p) => (p.abierto ? { ...p, abierto: false } : p)); }, [ruta]);

  const abrirCuenta = useCallback((vista, mensaje = '') => setPanel({ abierto: true, vista: vista || 'entrar', mensaje }), []);
  const cerrarCuenta = useCallback(() => setPanel((p) => ({ ...p, abierto: false })), []);
  const salir = useCallback(async () => {
    await clienteNavegador().auth.signOut();
    setPanel((p) => ({ ...p, abierto: false }));
  }, []);

  const valor = {
    usuario, perfil, listo, nombre: primerNombre(perfil, usuario), esEquipo: Boolean(perfil?.equipo),
    panel, abrirCuenta, cerrarCuenta, salir, recargarPerfil: async () => cargarPerfil((await clienteNavegador().auth.getSession()).data.session),
  };

  return (
    <CuentaContexto.Provider value={valor}>
      {children}
      {!ruta.startsWith('/admin') && <PanelCuenta />}
    </CuentaContexto.Provider>
  );
}
