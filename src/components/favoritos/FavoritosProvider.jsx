'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';

// Favoritos: las joyas que el cliente guarda con el corazón.
// Se guardan en el navegador (no necesita cuenta) y se sincronizan entre pestañas.
const CLAVE = 'zenit-favoritos';
const Contexto = createContext(null);

export function FavoritosProvider({ children }) {
  const [lista, setLista] = useState([]); // slugs
  const [cargado, setCargado] = useState(false);

  useEffect(() => {
    try {
      const g = JSON.parse(localStorage.getItem(CLAVE) || '[]');
      if (Array.isArray(g)) setLista(g.filter((s) => typeof s === 'string'));
    } catch {}
    setCargado(true);
  }, []);

  useEffect(() => {
    if (!cargado) return;
    try { localStorage.setItem(CLAVE, JSON.stringify(lista)); } catch {}
  }, [lista, cargado]);

  useEffect(() => {
    const alCambiar = (e) => {
      if (e.key !== CLAVE) return;
      try { setLista(JSON.parse(e.newValue || '[]')); } catch {}
    };
    window.addEventListener('storage', alCambiar);
    return () => window.removeEventListener('storage', alCambiar);
  }, []);

  const alternar = useCallback((slug) => {
    setLista((a) => (a.includes(slug) ? a.filter((s) => s !== slug) : [slug, ...a]));
  }, []);

  const valor = { lista, cargado, cantidad: lista.length, alternar, es: (slug) => lista.includes(slug) };
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useFavoritos() {
  const c = useContext(Contexto);
  if (!c) throw new Error('useFavoritos debe usarse dentro de FavoritosProvider');
  return c;
}
