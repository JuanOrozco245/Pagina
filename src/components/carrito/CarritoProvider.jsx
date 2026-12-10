'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import MiniCarrito from './MiniCarrito';

// Carrito de compras: se guarda en el navegador del cliente (localStorage),
// así no se pierde al recargar ni al cerrar la pestaña.
const CLAVE = 'zenit-carrito';
const CarritoContexto = createContext(null);

export function CarritoProvider({ productos, children }) {
  const [items, setItems] = useState([]); // [{ slug, cantidad }]
  const [cargado, setCargado] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const [ultimoAgregado, setUltimoAgregado] = useState(null);

  useEffect(() => {
    try {
      const guardado = JSON.parse(localStorage.getItem(CLAVE) || '[]');
      if (Array.isArray(guardado)) setItems(guardado.filter((i) => i && i.slug && i.cantidad > 0));
    } catch {}
    setCargado(true);
  }, []);

  useEffect(() => {
    if (!cargado) return;
    try { localStorage.setItem(CLAVE, JSON.stringify(items)); } catch {}
  }, [items, cargado]);

  // Mantiene el carrito sincronizado entre pestañas abiertas
  useEffect(() => {
    const alCambiar = (e) => {
      if (e.key !== CLAVE) return;
      try { setItems(JSON.parse(e.newValue || '[]')); } catch {}
    };
    window.addEventListener('storage', alCambiar);
    return () => window.removeEventListener('storage', alCambiar);
  }, []);

  const porSlug = useMemo(() => Object.fromEntries(productos.map((p) => [p.slug, p])), [productos]);
  const refProductos = useRef(porSlug);
  refProductos.current = porSlug;

  // Máximo que se puede llevar: las unidades disponibles en inventario (y nunca más de 10 por pedido)
  const maximoDe = (slug) => {
    const s = refProductos.current[slug]?.stock;
    return typeof s === 'number' ? Math.max(0, Math.min(10, s)) : 10;
  };

  const agregar = useCallback((slug, cantidad = 1, { abrir = true } = {}) => {
    setItems((actual) => {
      const existe = actual.find((i) => i.slug === slug);
      const max = maximoDe(slug);
      if (max <= 0) return actual;
      if (existe) return actual.map((i) => (i.slug === slug ? { ...i, cantidad: Math.min(max, i.cantidad + cantidad) } : i));
      return [...actual, { slug, cantidad: Math.min(max, cantidad) }];
    });
    setUltimoAgregado({ slug, momento: Date.now() });
    // El carrito se abre solo la primera vez que se agrega algo; después basta el número verde.
    if (abrir) {
      let yaVisto = false;
      try { yaVisto = sessionStorage.getItem('zenit-carrito-abierto') === '1'; sessionStorage.setItem('zenit-carrito-abierto', '1'); } catch {}
      if (!yaVisto) setAbierto(true);
    }
  }, []);

  const cambiarCantidad = useCallback((slug, cantidad) => {
    setItems((actual) =>
      cantidad <= 0
        ? actual.filter((i) => i.slug !== slug)
        : actual.map((i) => (i.slug === slug ? { ...i, cantidad: Math.min(Math.max(1, maximoDe(slug)), cantidad) } : i)),
    );
  }, []);

  const quitar = useCallback((slug) => setItems((actual) => actual.filter((i) => i.slug !== slug)), []);
  const vaciar = useCallback(() => setItems([]), []);

  // Solo productos que siguen existiendo en el catálogo
  const lineas = useMemo(
    () => items.filter((i) => porSlug[i.slug]).map((i) => {
      const producto = porSlug[i.slug];
      const stock = typeof producto.stock === 'number' ? producto.stock : null;
      return { ...i, producto, maximo: stock == null ? 10 : Math.min(10, stock), agotado: stock === 0, excede: stock != null && i.cantidad > stock };
    }),
    [items, porSlug],
  );
  const cantidadTotal = lineas.reduce((s, l) => s + l.cantidad, 0);
  const preciosCompletos = lineas.length > 0 && lineas.every((l) => l.producto.precio != null);
  const subtotal = preciosCompletos ? lineas.reduce((s, l) => s + l.cantidad * l.producto.precio, 0) : null;

  const hayProblemas = lineas.some((l) => l.agotado || l.excede);
  const valor = {
    porSlug, lineas, cantidadTotal, subtotal, cargado, ultimoAgregado, hayProblemas,
    agregar, cambiarCantidad, quitar, vaciar,
    abierto, abrir: () => setAbierto(true), cerrar: () => setAbierto(false),
  };

  return (
    <CarritoContexto.Provider value={valor}>
      {children}
      <MiniCarrito />
    </CarritoContexto.Provider>
  );
}

export function useCarrito() {
  const c = useContext(CarritoContexto);
  if (!c) throw new Error('useCarrito debe usarse dentro de CarritoProvider');
  return c;
}
