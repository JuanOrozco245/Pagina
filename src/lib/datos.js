export { formatoPrecio } from './formato';
import productos from '@/data/productos.json';
import categorias from '@/data/categorias.json';
import sitio from '@/data/sitio.json';

export { sitio, categorias };

export function todosLosProductos() {
  return productos.filter((p) => p.disponible !== false);
}

export function productosDestacados(limite = 8) {
  return todosLosProductos().filter((p) => p.destacado).slice(0, limite);
}

export function productosDeCategoria(slug) {
  return todosLosProductos().filter((p) => p.categoria === slug);
}

export function buscarProducto(slug) {
  return todosLosProductos().find((p) => p.slug === slug);
}

export function buscarCategoria(slug) {
  return categorias.find((c) => c.slug === slug);
}

export function relacionados(producto, limite = 4) {
  return productosDeCategoria(producto.categoria)
    .filter((p) => p.slug !== producto.slug)
    .slice(0, limite);
}


export function enlaceWhatsApp(mensaje) {
  if (!sitio.whatsapp) return null;
  const numero = sitio.whatsapp.replace(/\D/g, '');
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}
