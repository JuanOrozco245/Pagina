// Funciones de formato que sirven tanto en el servidor como en el navegador.
export function formatoPrecio(precio) {
  if (precio == null) return 'Precio por confirmar';
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(precio);
}
