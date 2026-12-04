/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
    // Guarda la copia optimizada de cada foto solo 1 minuto (por defecto eran 4 horas),
    // para que al reemplazar una foto con el mismo nombre se vea la nueva enseguida.
    minimumCacheTTL: 60,
    // Fotos subidas desde el panel /admin (Supabase Storage)
    remotePatterns: [
      { protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/object/public/**' },
    ],
  },
};

export default nextConfig;
