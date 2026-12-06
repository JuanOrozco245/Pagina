import { cache } from 'react';
import { connection } from 'next/server';
import productosRespaldo from '@/data/productos.json';
import categorias from '@/data/categorias.json';
import sitio from '@/data/sitio.json';
import { clienteServidor, hayBaseDeDatos, urlFoto } from './supabase';

export { formatoPrecio } from './formato';
export { sitio, categorias };

const SIN_FOTO = '/imagenes/marca/zenit-z.png';

function desdeBaseDeDatos(p) {
  const fotos = [...(p.producto_imagenes || [])].sort((a, b) => a.orden - b.orden).map((f) => urlFoto(f.ruta));
  return {
    slug: p.slug,
    nombre: p.nombre,
    descripcion: p.descripcion,
    categoria: p.categoria_slug,
    publico: p.publico,
    estilo: p.estilo_slug,
    precio: p.precio,
    caracteristicas: p.caracteristicas || [],
    destacado: p.destacado,
    etiqueta: p.etiqueta,
    stock: p.stock,
    agotado: p.stock <= 0,
    imagenes: fotos.length ? fotos : [SIN_FOTO],
  };
}

// Todos los productos visibles de la tienda.
// Se leen de Supabase en cada visita, así los cambios del panel /admin se ven al recargar.
// Si Supabase no está configurado o falla, se usa la lista de respaldo (src/data/productos.json).
export const obtenerProductos = cache(async () => {
  if (hayBaseDeDatos) {
    await connection();
    const { data, error } = await clienteServidor()
      .from('productos')
      .select('slug, nombre, descripcion, categoria_slug, publico, estilo_slug, precio, caracteristicas, destacado, etiqueta, stock, orden, producto_imagenes(ruta, orden)')
      .eq('visible', true)
      .order('orden')
      .order('nombre');
    if (!error) return data.map(desdeBaseDeDatos);
    console.error('[Zenit] No se pudieron leer los productos de Supabase; se usa la lista de respaldo.', error.message);
  }
  return productosRespaldo.filter((p) => p.disponible !== false).map((p) => ({ ...p, agotado: false }));
});

export async function obtenerProducto(slug) {
  return (await obtenerProductos()).find((p) => p.slug === slug);
}

export function buscarCategoria(slug) {
  return categorias.find((c) => c.slug === slug);
}

export function relacionados(producto, lista, limite = 4) {
  return lista.filter((p) => p.categoria === producto.categoria && p.slug !== producto.slug).slice(0, limite);
}

export function enlaceWhatsApp(mensaje) {
  if (!sitio.whatsapp) return null;
  const numero = sitio.whatsapp.replace(/\D/g, '');
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}
