'use client';

import { useEffect } from 'react';

// Cuando alguien abre el enlace de "restablecer contraseña" que manda Supabase, llega a la página
// con datos al final de la dirección (#...type=recovery). Aquí lo mandamos a la pantalla de nueva contraseña.
export default function RedirigirRecuperacion() {
  useEffect(() => {
    const h = window.location.hash;
    const esRecuperacion = h.includes('type=recovery') || h.includes('error_code=otp_expired');
    if (esRecuperacion && !window.location.pathname.endsWith('/nueva-clave')) {
      window.location.replace('/cuenta/nueva-clave' + h);
    }
  }, []);
  return null;
}
