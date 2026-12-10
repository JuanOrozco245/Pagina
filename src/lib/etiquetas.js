// Textos que se muestran sobre las joyas. Sirven en el servidor y en el navegador.

export const ETIQUETAS = { nuevo: 'Nuevo', mas_vendido: 'Más vendido', edicion_limitada: 'Edición limitada', favorito: 'Favorito' };

// Etiqueta de la tarjeta: la que elijas en el panel, o "Últimas unidades" automática cuando quedan 1 o 2.
export function etiquetaDe(p) {
  if (p.agotado) return null;
  if (p.etiqueta && ETIQUETAS[p.etiqueta]) return ETIQUETAS[p.etiqueta];
  if (typeof p.stock === 'number' && p.stock > 0 && p.stock <= 2) return p.stock === 1 ? 'Última unidad' : 'Últimas 2';
  return null;
}

// Aviso de pocas unidades junto al precio: sale solo cuando quedan 1 o 2 en bodega.
export function avisoStock(p) {
  if (p.agotado || typeof p.stock !== 'number' || p.stock <= 0 || p.stock > 2) return null;
  return p.stock === 1 ? 'Última unidad disponible' : 'Quedan 2 unidades';
}

// Máximo de unidades que se pueden pedir de una joya (nunca más de 10).
export function maximoDe(p) {
  return typeof p.stock === 'number' ? Math.min(10, p.stock) : 10;
}
