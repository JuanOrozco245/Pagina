import sitio from '@/data/sitio.json';
import styles from './FranjaConfianza.module.css';

// Franja de confianza: lo que hace sentir seguro al cliente antes de comprar.
// Los textos se cambian en src/data/sitio.json → "confianza".
const ICONOS = {
  oro: <path d="M4 15l3-7h10l3 7-8 5-8-5zM7 8l5 12M17 8l-5 12M4 15h16" />,
  precio: <><path d="M3 12V4h8l10 10-8 8L3 12z" /><circle cx="7.5" cy="7.5" r="1.3" /></>,
  chat: <path d="M4 18l1.4-3.6A7.5 7.5 0 1 1 9 19.2L4 20z" />,
  escudo: <><path d="M12 3l7 3v5c0 4.6-3 8.3-7 10-4-1.7-7-5.4-7-10V6l7-3z" /><path d="M8.8 12.2l2.2 2.2 4.2-4.4" /></>,
  envio: <><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="17.5" r="1.6" /><circle cx="17" cy="17.5" r="1.6" /></>,
};

export default function FranjaConfianza({ compacta = false }) {
  const items = sitio.confianza || [];
  if (!items.length) return null;
  return (
    <ul className={compacta ? styles.compacta : styles.franja}>
      {items.map((it) => (
        <li key={it.titulo}>
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round">
            {ICONOS[it.icono] || ICONOS.escudo}
          </svg>
          <div>
            <strong>{it.titulo}</strong>
            <span>{it.texto}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
