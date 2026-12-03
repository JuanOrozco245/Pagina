import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PieCondicional from '@/components/PieCondicional';
import { CarritoProvider } from '@/components/carrito/CarritoProvider';
import { todosLosProductos } from '@/lib/datos';

export const metadata = {
  title: { default: 'Zenit · Joyería', template: '%s · Zenit' },
  description: 'Topos, pulseras y cadenas Zenit.',
};

export const viewport = {
  themeColor: '#f6ece6',
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>
        <CarritoProvider productos={todosLosProductos()}>
          <Header />
          <main>{children}</main>
          <PieCondicional><Footer /></PieCondicional>
        </CarritoProvider>
      </body>
    </html>
  );
}
