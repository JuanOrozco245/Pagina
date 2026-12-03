'use client';

import { useEffect, useRef } from 'react';
import styles from './BrillosPortada.module.css';

// Destellos dorados que flotan sobre la portada y un brillo que "respira" en el haz de luz.
// Se desactiva si la persona tiene activado "reducir movimiento" en su equipo.
export default function BrillosPortada() {
  const lienzo = useRef(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = lienzo.current;
    const ctx = canvas.getContext('2d');
    let ancho, alto, dpr, cuadro;
    let particulas = [];

    const nueva = (inicio) => {
      // Más destellos a los lados, donde está la nebulosa
      const lado = Math.random();
      const x = lado < 0.42 ? Math.random() * 0.38 : lado < 0.84 ? 0.62 + Math.random() * 0.38 : Math.random();
      return {
        x: x * ancho,
        y: inicio ? Math.random() * alto : alto + 10,
        r: 0.6 + Math.random() * 2.2,
        vy: 0.12 + Math.random() * 0.45,
        vx: (Math.random() - 0.5) * 0.18,
        fase: Math.random() * Math.PI * 2,
        vel: 0.01 + Math.random() * 0.03,
        tono: Math.random() < 0.75 ? '255, 214, 150' : '255, 245, 225',
      };
    };

    const ajustar = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      ancho = canvas.clientWidth;
      alto = canvas.clientHeight;
      canvas.width = ancho * dpr;
      canvas.height = alto * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cantidad = Math.round(Math.min(110, (ancho * alto) / 14000));
      particulas = Array.from({ length: cantidad }, () => nueva(true));
    };

    const dibujar = () => {
      ctx.clearRect(0, 0, ancho, alto);
      for (const p of particulas) {
        p.y -= p.vy;
        p.x += p.vx + Math.sin(p.fase) * 0.15;
        p.fase += p.vel;
        if (p.y < -10) Object.assign(p, nueva(false));
        const brillo = 0.35 + 0.65 * Math.abs(Math.sin(p.fase));
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
        g.addColorStop(0, `rgba(${p.tono}, ${0.95 * brillo})`);
        g.addColorStop(0.35, `rgba(${p.tono}, ${0.35 * brillo})`);
        g.addColorStop(1, `rgba(${p.tono}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      cuadro = requestAnimationFrame(dibujar);
    };

    ajustar();
    dibujar();
    window.addEventListener('resize', ajustar);
    const alCambiarVisibilidad = () => {
      cancelAnimationFrame(cuadro);
      if (!document.hidden) dibujar();
    };
    document.addEventListener('visibilitychange', alCambiarVisibilidad);
    return () => {
      cancelAnimationFrame(cuadro);
      window.removeEventListener('resize', ajustar);
      document.removeEventListener('visibilitychange', alCambiarVisibilidad);
    };
  }, []);

  return (
    <>
      <div className={styles.haz} aria-hidden="true" />
      <canvas ref={lienzo} className={styles.lienzo} aria-hidden="true" />
    </>
  );
}
