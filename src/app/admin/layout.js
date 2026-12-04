import SesionAdmin from '@/components/admin/SesionAdmin';

export const metadata = {
  title: 'Panel',
  robots: { index: false, follow: false },
};

export default function LayoutAdmin({ children }) {
  return <SesionAdmin>{children}</SesionAdmin>;
}
