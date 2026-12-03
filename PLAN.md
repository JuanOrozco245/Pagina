# ZENIT 2.0 · Plan del proyecto

Memoria del proyecto: decisiones tomadas, estado actual y pendientes. Si abres un chat nuevo, pásale este archivo a Claude.

## Marca
- Nombre: **Zenit** (una N). Logo: diamante de líneas + ZENIT + JOYERÍA (`src/components/Logo.jsx`).
- Productos: topos, pulseras y cadenas. Tienda **mixta** (ella y él).
- Juan NO quiere el eslogan "oro de 18 kilates" a la vista (solo en la ficha "Material" del producto).

## Dirección visual actual (1 dic 2026)
- Portada: imagen fija "Elegancia dorada sobre fondo espresso" a pantalla completa, **sin difuminado ni fundido**. Texto "COLECCIÓN" + botón a la izquierda, en el espacio oscuro.
- **El espresso es SOLO para la portada.** Todo lo demás (catálogo, producto, carrito, Acerca de) va en **blanco elegante**: fondo blanco cálido, texto cacao, detalles dorados. Colores en `src/app/globals.css` (variables --fondo, --texto, --oro, --acento...).
- Fotos de producto: fondo claro con luz cálida (las aprobadas). Existe una variante espresso (`herramientas/componer_espresso.py`) que Juan NO quiere en el catálogo.
- Tipografía: Oswald en mayúsculas (títulos, menú, botones), Cormorant (logo), Jost (textos).
- Menú: Inicio · Productos · Acerca de | logo | Contacto + carrito.
- La portada es una sola pantalla, sin scroll ni pie de página.

## Lo que Juan rechazó (no repetir)
- Destellos flotando, "luz viva" animada, brillos sobre la imagen.
- Difuminados o efectos que no pidió. Proponer primero, no inventar.
- Títulos enormes en el catálogo.
- Ella/Él en el menú principal (va solo dentro del catálogo).
- Frases como "Luz de cenit", "Deseo eterno", "Oro de 18 kilates" en la portada.

## Funciona
- Catálogo (`/productos`): encabezado compacto; Todo · Ella · Él; categorías; estilo (corazones, cruces, celestiales, naturaleza); ordenar. Al bajar, botón lateral FILTROS con panel. Filtros en la URL.
- Carrito: añadir desde tarjetas y producto, cantidades, quitar, guardado en el navegador, carrito lateral, página `/carrito`, número verde bajo el ícono.
- Portada con fundido programado (si se ponen 2+ imágenes en `sitio.json → portada.imagenes`, alternan con fundido de 3 s).
- Transición suave entre páginas. Responsive (computador y celular).

## Pendiente
- Precios (hoy "Precio por confirmar") y pasarela de pagos (Wompi o Mercado Pago).
- Número de WhatsApp en `src/data/sitio.json`.
- Revisar nombres de productos y clasificación ella/unisex/él (`publico` en `productos.json`).
- Fotos de pulseras y cadenas; fotos "puesto" (hombre/mujer) generadas con Gemini.
- Texto real de "Acerca de". Páginas legales. Publicar en Vercel + GitHub.
