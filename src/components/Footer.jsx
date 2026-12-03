import Link from 'next/link';
import Logo from './Logo';
import { categorias } from '@/lib/datos';
import styles from './Footer.module.css';

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`contenedor ${styles.grid}`}>
        <div className={styles.marca}>
          <Logo tamano="grande" />
          <p>Joyas para desear.</p>
        </div>
        <div>
          <h3>Colecciones</h3>
          <ul>
            {categorias.map((c) => (
              <li key={c.slug}><Link href={`/productos?categoria=${c.slug}`}>{c.nombre}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Zenit</h3>
          <ul>
            <li><Link href="/nosotros">Nosotros</Link></li>
            <li><Link href="/nosotros#contacto">Contacto</Link></li>
          </ul>
        </div>
      </div>
      <div className={`contenedor ${styles.legal}`}>
        <span>© {new Date().getFullYear()} Zenit</span>
      </div>
    </footer>
  );
}
