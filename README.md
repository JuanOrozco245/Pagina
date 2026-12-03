# Zenit · Página web

Tienda de joyería en oro de 18 kilates. Hecha con [Next.js](https://nextjs.org).

## Cómo verla en tu computador

Necesitas tener instalado **Node.js** (versión 20 o superior). Para comprobarlo, abre una terminal y escribe `node -v`.

1. Abre esta carpeta (`Pagina`) en VS Code.
2. Abre la terminal de VS Code (menú **Terminal → Nueva terminal**).
3. La primera vez, instala las dependencias:
   ```
   npm install
   ```
4. Inicia la página:
   ```
   npm run dev
   ```
5. Abre en el navegador: **http://localhost:3000**

Los cambios que hagas se ven al instante. Para detenerla, presiona `Ctrl + C` en la terminal.

## Dónde se cambia cada cosa

| Quiero cambiar…                          | Archivo o carpeta                         |
| ---------------------------------------- | ----------------------------------------- |
| Productos (nombre, precio, foto, etc.)   | `src/data/productos.json`                 |
| Categorías                               | `src/data/categorias.json`                |
| Textos de portada, banner, WhatsApp      | `src/data/sitio.json`                     |
| Fotos de productos                       | `public/imagenes/productos/`              |
| Imagen de portada                        | `public/imagenes/portadas/`               |
| Banners                                  | `public/imagenes/banners/`                |
| Imágenes de categorías                   | `public/imagenes/categorias/`             |
| Colores y tipografías                    | `src/app/globals.css` (al inicio)         |

### Agregar un producto

1. Pon la foto en `public/imagenes/productos/`, por ejemplo `pulsera-eslabon.webp`.
2. En `src/data/productos.json`, copia un producto existente y cambia sus datos:
   ```json
   {
     "slug": "pulsera-eslabon",
     "nombre": "Pulsera Eslabón",
     "categoria": "pulseras",
     "material": "Oro de 18 kilates",
     "precio": 450000,
     "imagenes": ["/imagenes/productos/pulsera-eslabon.webp"],
     "destacado": false,
     "disponible": true,
     "descripcion": "Pulsera en oro de 18 kilates."
   }
   ```
   - `slug`: el nombre en la dirección web. Sin espacios, tildes ni mayúsculas.
   - `precio`: en pesos, sin puntos. Usa `null` para mostrar "Precio por confirmar".
   - `destacado`: `true` para que aparezca en la portada.
   - `disponible`: `false` para ocultarlo sin borrarlo.

### Configurar WhatsApp

En `src/data/sitio.json`, escribe tu número con el indicativo del país: `"whatsapp": "573001234567"`.

## Fotos de producto

La carpeta `herramientas/` tiene los scripts que dejan las fotos con el estilo "Luz de cenit" (recorte del fondo y composición). Claude los usa para procesar las fotos nuevas.
