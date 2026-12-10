import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import RedirigirRecuperacion from '@/components/RedirigirRecuperacion';
import CuentaProvider from '@/components/cuenta/CuentaProvider';
import PieCondicional from '@/components/PieCondicional';
import WhatsAppFlotante from '@/components/WhatsAppFlotante';
import { FavoritosProvider } from '@/components/favoritos/FavoritosProvider';
import { VistaRapidaProvider } from '@/components/vistaRapida/VistaRapidaProvider';
import { CarritoProvider } from '@/components/carrito/CarritoProvider';
import { obtenerProductos } from '@/lib/datos';

export const metadata = {
  title: { default: 'Zenit · Joyería', template: '%s · Zenit' },
  description: 'Topos, pulseras y cadenas Zenit.',
};

export const viewport = {
  themeColor: '#f6ece6',
};

export default async function RootLayout({ children }) {
  const productos = await obtenerProductos();
  return (
    <html lang="es">
      <body>
        <RedirigirRecuperacion />
        <CuentaProvider>
          <CarritoProvider productos={productos}>
            <FavoritosProvider>
              <VistaRapidaProvider>
                <Header />
                <main>{children}</main>
                <PieCondicional><Footer /></PieCondicional>
                <WhatsAppFlotante />
              </VistaRapidaProvider>
            </FavoritosProvider>
          </CarritoProvider>
        </CuentaProvider>
      </body>
    </html>
  );
}
