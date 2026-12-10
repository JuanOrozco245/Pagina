'use client';

import { formatoPrecio } from '@/lib/formato';
import styles from './FiltroPrecio.module.css';

// Rangos rápidos (en pesos). null = sin límite.
export const RANGOS = [
  { id: 'r1', nombre: 'Menos de $300 mil', desde: null, hasta: 299999 },
  { id: 'r2', nombre: '$300 mil – $500 mil', desde: 300000, hasta: 500000 },
  { id: 'r3', nombre: 'Más de $500 mil', desde: 500001, hasta: null },
];

const PASO = 10000;

// Filtro por precio: barra con dos puntos (desde – hasta) y rangos rápidos.
// valor = { desde, hasta } (null = sin filtro). limites = { min, max } de los precios del catálogo.
export default function FiltroPrecio({ limites, valor, alCambiar, contar }) {
  const { min, max } = limites;
  const desde = valor?.desde ?? min;
  const hasta = valor?.hasta ?? max;
  const unico = min === max;

  const fijar = (d, h) => {
    const nd = Math.max(min, Math.min(d, h));
    const nh = Math.min(max, Math.max(d, h));
    alCambiar(nd <= min && nh >= max ? null : { desde: nd, hasta: nh });
  };
  const pct = (v) => (unico ? 0 : ((v - min) / (max - min)) * 100);

  return (
    <div className={styles.filtro}>
      {unico ? (
        <p className={styles.unico}>Por ahora todas las piezas cuestan {formatoPrecio(min)}.</p>
      ) : (
        <>
          <div className={styles.barra} style={{ '--a': `${pct(desde)}%`, '--b': `${pct(hasta)}%` }}>
            <input
              type="range" min={min} max={max} step={PASO} value={desde}
              onChange={(e) => fijar(Math.min(Number(e.target.value), hasta), hasta)}
              aria-label="Precio desde"
            />
            <input
              type="range" min={min} max={max} step={PASO} value={hasta}
              onChange={(e) => fijar(desde, Math.max(Number(e.target.value), desde))}
              aria-label="Precio hasta"
            />
          </div>
          <div className={styles.valores}>
            <span>{formatoPrecio(desde)}</span>
            <span>{formatoPrecio(hasta)}</span>
          </div>
        </>
      )}
      <div className={styles.rapidos}>
        {RANGOS.map((r) => {
          const n = contar(r.desde, r.hasta);
          const activo = valor && (valor.desde ?? min) === Math.max(min, r.desde ?? min) && (valor.hasta ?? max) === Math.min(max, r.hasta ?? max);
          return (
            <button
              key={r.id} type="button" disabled={n === 0} aria-pressed={!!activo}
              className={activo ? styles.activo : undefined}
              onClick={() => (activo ? alCambiar(null) : alCambiar({ desde: Math.max(min, r.desde ?? min), hasta: Math.min(max, r.hasta ?? max) }))}
            >
              {r.nombre} <small>{n}</small>
            </button>
          );
        })}
      </div>
    </div>
  );
}
