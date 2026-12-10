'use client';

import { useEffect, useMemo, useState } from 'react';
import { clienteNavegador } from '@/lib/supabase';
import { clave, numero, pesos } from './utiles';
import styles from './admin.module.css';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

// $1.250.000 → "$1,3 M" · $320.000 → "$320 mil"
const compacto = (n) => {
  const s = n < 0 ? '−' : '';
  const a = Math.abs(n);
  return a >= 1e6 ? `${s}$${(a / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M` : a >= 1000 ? `${s}$${Math.round(a / 1000)} mil` : `${s}$${Math.round(a)}`;
};

// Tablero: solo cifras. Ventas y utilidad mes a mes del año elegido.
export default function Tablero() {
  const sb = clienteNavegador();
  const anioActual = new Date().getFullYear();
  const [anio, setAnio] = useState(anioActual);
  const [tipo, setTipo] = useState('reales');
  // Qué ventas suman: 'todas' (todo menos canceladas) o 'cobradas' (pagadas, enviadas o entregadas)
  const [estado, setEstado] = useState('todas');
  const [anios, setAnios] = useState([anioActual]);
  const [resumen, setResumen] = useState(null);
  const [meses, setMeses] = useState(null);
  const [error, setError] = useState('');

  // Años con ventas, para el selector
  useEffect(() => {
    sb.rpc('ventas_por_periodo', { p_agrupar: 'anio', p_desde: new Date(2000, 0, 1).toISOString(), p_hasta: new Date(anioActual + 1, 0, 1).toISOString(), p_tipo: 'todas' })
      .then(({ data }) => setAnios([...new Set([...(data || []).map((x) => Number(x.periodo.slice(0, 4))), anioActual])].sort((a, b) => b - a)));
  }, [sb, anioActual]);

  useEffect(() => {
    const r = { p_desde: new Date(anio, 0, 1).toISOString(), p_hasta: new Date(anio + 1, 0, 1).toISOString(), p_tipo: tipo, p_estado: estado };
    setMeses(null);
    Promise.all([sb.rpc('resumen_ventas', r), sb.rpc('ventas_por_periodo', { p_agrupar: 'mes', ...r })]).then(([a, b]) => {
      if (a.error) { setError('No se pudo cargar el tablero. Revisa que los archivos 08 y 10 de Supabase se hayan ejecutado.'); return; }
      setResumen(a.data);
      const mapa = Object.fromEntries((b.data || []).map((x) => [x.periodo, x]));
      setMeses(MESES.map((nombre, i) => {
        const fila = mapa[clave(new Date(anio, i, 1))];
        const ventas = Number(fila?.ventas || 0); const costo = Number(fila?.costo || 0);
        return { i, nombre, corto: MESES_CORTOS[i], ventas, costo, margen: ventas - costo, unidades: Number(fila?.unidades || 0), pedidos: Number(fila?.pedidos || 0) };
      }));
    });
  }, [anio, tipo, estado, sb]);

  const maxVentas = useMemo(() => Math.max(1, ...(meses || []).map((m) => m.ventas)), [meses]);
  const maxMargen = useMemo(() => Math.max(1, ...(meses || []).map((m) => Math.abs(m.margen))), [meses]);
  const hayPerdida = (meses || []).some((m) => m.margen < 0);

  if (error) return <p className={styles.error}>{error}</p>;

  const ventas = resumen?.ventas || 0;
  const costo = resumen?.costo || 0;
  const utilidad = ventas - costo;
  const pct = ventas ? Math.round((utilidad / ventas) * 100) : 0;
  const ticket = resumen?.pedidos ? ventas / resumen.pedidos : 0;
  const pctDe = (m) => (m.ventas ? `${Math.round((m.margen / m.ventas) * 100)}%` : '');

  return (
    <>
      <div className={styles.barraTablero}>
        <h1 className={styles.titulo}>Resultados {anio}{tipo === 'prueba' ? ' · ventas de prueba' : tipo === 'todas' ? ' · reales y de prueba' : ''}{estado === 'cobradas' ? ' · solo cobradas' : ''}</h1>
        <div className={styles.filtrosGrafica}>
        <div className={styles.segmentos} role="group" aria-label="Tipo de ventas">
          {[['reales', 'Reales'], ['prueba', 'Pruebas'], ['todas', 'Todas']].map(([k, t]) => (
            <button key={k} type="button" aria-pressed={tipo === k} onClick={() => setTipo(k)}>{t}</button>
          ))}
        </div>
        <div className={styles.segmentos} role="group" aria-label="Qué ventas suman">
          {[['todas', 'Registradas'], ['cobradas', 'Cobradas']].map(([k, t]) => (
            <button key={k} type="button" aria-pressed={estado === k} onClick={() => setEstado(k)}
              title={k === 'todas' ? 'Todas las ventas registradas, menos las canceladas' : 'Solo ventas pagadas, enviadas o entregadas'}>{t}</button>
          ))}
        </div>
        <select className={styles.selectBonito} value={anio} onChange={(e) => setAnio(Number(e.target.value))} aria-label="Año">
          {anios.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        </div>
      </div>

      <div className={styles.metricas}>
        <Metrica titulo="Ventas" valor={resumen ? pesos(ventas) : '…'} tono="ventas" />
        <Metrica titulo="Costo" valor={resumen ? pesos(costo) : '…'} tono="costo" />
        <Metrica titulo={utilidad < 0 ? 'Pérdida' : 'Utilidad'} valor={resumen ? pesos(utilidad) : '…'} tono={utilidad < 0 ? 'perdida' : 'utilidad'} nota={resumen && ventas ? `${pct}% de margen` : null} />
        <Metrica titulo="Unidades vendidas" valor={resumen ? numero(resumen.unidades) : '…'} />
        <Metrica titulo="Número de ventas" valor={resumen ? numero(resumen.pedidos) : '…'} />
        <Metrica titulo="Ticket promedio" valor={resumen ? pesos(ticket) : '…'} />
      </div>

      <section className={styles.bloque}>
        <h2 className={styles.subtitulo}>Ventas por mes</h2>
        {!meses ? <p className={styles.suave}>Cargando…</p> : (
          <>
            <div className={styles.graficaMarco}>
              <div className={styles.ejeY} aria-hidden="true">
                {[1, 0.75, 0.5, 0.25, 0].map((f) => <span key={f}>{compacto(maxVentas * f)}</span>)}
              </div>
              <div className={styles.graficaMeses} role="img" aria-label="Ventas por mes: costo más margen">
                {meses.map((m) => (
                  <div key={m.i} className={styles.mesCol}
                    title={`${m.nombre} ${anio}\nVenta: ${pesos(m.ventas)}\nCosto: ${pesos(m.costo)}\nMargen: ${pesos(m.margen)} ${pctDe(m)}\nUnidades: ${m.unidades} · Ventas: ${m.pedidos}`}>
                    <div className={styles.mesBarraZona}>
                      {m.ventas > 0 && (
                        <div className={styles.barraApilada} style={{ height: `${(m.ventas / maxVentas) * 100}%` }}>
                          <span className={styles.valorTotal}>{compacto(m.ventas)}</span>
                          <span className={m.margen < 0 ? styles.segPerdida : styles.segMargen} style={{ height: `${Math.max(0, Math.min(100, (m.margen / m.ventas) * 100))}%` }} />
                          <span className={styles.segCosto} style={{ height: `${Math.min(100, (m.costo / m.ventas) * 100)}%` }} />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className={styles.filaMeses}>
              <span className={styles.rotuloFila} />
              {meses.map((m) => (
                <div key={m.i} className={styles.datoMes}>
                  <strong>{m.corto}</strong>
                  {m.ventas > 0 ? (
                    <>
                      <span className={m.margen < 0 ? styles.textoPerdida : styles.textoMargen}>{compacto(m.margen)}</span>
                      <span className={m.margen < 0 ? styles.textoPerdida : styles.textoMargen}>{pctDe(m)}</span>
                    </>
                  ) : <span className={styles.sinDato}>—</span>}
                </div>
              ))}
            </div>
            <div className={styles.leyenda}>
              <span><i className={styles.colorVentas} /> Costo</span>
              <span><i className={styles.colorUtilidad} /> Margen de ganancia</span>
              <span>Barra completa = total vendido · debajo: margen en pesos y porcentaje</span>
            </div>
          </>
        )}
      </section>

      <section className={styles.bloque}>
        <h2 className={styles.subtitulo}>Utilidad por mes</h2>
        {!meses ? <p className={styles.suave}>Cargando…</p> : (
          <>
            <div className={styles.graficaMarco}>
              <div className={`${styles.ejeY} ${styles.ejeCorto}`} aria-hidden="true">
                {[1, 0.5, 0].map((f) => <span key={f}>{compacto(maxMargen * f)}</span>)}
              </div>
              <div className={`${styles.graficaMeses} ${styles.graficaCorta}`} role="img" aria-label="Utilidad por mes">
                {meses.map((m) => (
                  <div key={m.i} className={styles.mesCol} title={`${m.nombre} ${anio}\n${m.margen < 0 ? 'Pérdida' : 'Utilidad'}: ${pesos(m.margen)} ${pctDe(m)}`}>
                    <div className={styles.mesBarraZona}>
                      {m.margen !== 0 && (
                        <div className={m.margen < 0 ? styles.barraPerdidaMes : styles.barraUtilidadMes} style={{ height: `${(Math.abs(m.margen) / maxMargen) * 100}%` }}>
                          <span className={styles.valorTotal}>{compacto(m.margen)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className={styles.filaMeses}>
              <span className={styles.rotuloFila} />
              {meses.map((m) => <div key={m.i} className={styles.datoMes}><strong>{m.corto}</strong></div>)}
            </div>
            <div className={styles.leyenda}>
              <span><i className={styles.colorUtilidad} /> Utilidad</span>
              {hayPerdida && <span><i className={styles.colorPerdida} /> Pérdida</span>}
            </div>
          </>
        )}
      </section>
    </>
  );
}

function Metrica({ titulo, valor, nota, tono }) {
  return (
    <div className={`${styles.metrica} ${tono ? styles['kpi_' + tono] : ''}`}>
      <span>{titulo}</span>
      <strong>{valor}</strong>
      {nota && <small>{nota}</small>}
    </div>
  );
}
