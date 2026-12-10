/** @type {import('next').NextConfig} */

const enDesarrollo = process.env.NODE_ENV !== 'production';

// Política de seguridad del contenido: el navegador solo carga cosas de la propia página y de Supabase.
// Bloquea scripts inyectados de otros sitios y que otra página meta a Zenit dentro de un marco (clickjacking).
const politica = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${enDesarrollo ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co",
  "font-src 'self' data:",
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co${enDesarrollo ? ' ws: http://localhost:*' : ''}`,
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ');

const encabezados = [
  { key: 'Content-Security-Policy', value: politica },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  ...(enDesarrollo ? [] : [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }]),
];

const nextConfig = {
  poweredByHeader: false,
  images: {
    formats: ['image/avif', 'image/webp'],
    // Calidades permitidas: 75 para fondos y portadas, 92 para las fotos de las joyas (se ven nítidas).
    qualities: [75, 92],
    // Guarda la copia optimizada de cada foto solo 1 minuto (por defecto eran 4 horas),
    // para que al reemplazar una foto con el mismo nombre se vea la nueva enseguida.
    minimumCacheTTL: 60,
    // Fotos subidas desde el panel /admin (Supabase Storage)
    remotePatterns: [
      { protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/object/public/**' },
    ],
  },
  async headers() {
    return [{ source: '/:path*', headers: encabezados }];
  },
};

export default nextConfig;
