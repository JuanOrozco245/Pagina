import { createClient } from '@supabase/supabase-js';

// Conexión con Supabase (la "bodega" de productos, fotos, usuarios y pedidos).
// La dirección y la llave "publishable" son PÚBLICAS: Supabase las diseñó para ir en la página
// (cualquier visitante las recibe en su navegador). La seguridad la ponen los permisos (RLS) de la base.
// Se pueden cambiar con un archivo .env.local (ver .env.example).
// NUNCA pongas aquí la llave "service_role" o "secret".
export const URL_SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://vrsuwgrsxjunbaisvxeq.supabase.co';
const LLAVE_PUBLICA =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'sb_publishable_57jNDUvXJrAV498-pRHesQ_WL-LW7tO';

export const hayBaseDeDatos = Boolean(URL_SUPABASE && LLAVE_PUBLICA);
export const CARPETA_FOTOS = 'productos';

// Para el servidor de la tienda: solo lee lo que un visitante puede ver.
export function clienteServidor() {
  return createClient(URL_SUPABASE, LLAVE_PUBLICA, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// Para el navegador (panel /admin): guarda la sesión de quien inicia sesión.
let clienteDelNavegador;
export function clienteNavegador() {
  if (!clienteDelNavegador) {
    clienteDelNavegador = createClient(URL_SUPABASE, LLAVE_PUBLICA, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'zenit-admin' },
    });
  }
  return clienteDelNavegador;
}

// Una foto puede estar dentro de la página ("/imagenes/...") o en Supabase Storage ("topos-alas/123.webp").
export function urlFoto(ruta) {
  if (!ruta) return null;
  if (ruta.startsWith('/') || ruta.startsWith('http')) return ruta;
  return `${URL_SUPABASE}/storage/v1/object/public/${CARPETA_FOTOS}/${ruta}`;
}
