'use client';

import { useState } from 'react';
import styles from './CampoClave.module.css';

// Campo de contraseña con un ojito para mostrarla u ocultarla.
export default function CampoClave({ value, onChange, autoComplete = 'current-password', id, placeholder, className = '' }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className={`${styles.campo} ${className}`}>
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        placeholder={placeholder}
        spellCheck={false}
        autoCapitalize="none"
      />
      <button
        type="button"
        className={styles.ojo}
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        aria-pressed={visible}
        title={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
      >
        {visible ? (
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A9.7 9.7 0 0 1 12 4.9c5 0 8.6 4.3 9.6 7.1-.4 1.1-1.2 2.5-2.4 3.7M6.3 6.3C4.3 7.6 2.9 9.6 2.4 12c1 2.8 4.6 7.1 9.6 7.1 1.8 0 3.4-.5 4.8-1.3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.4 12C3.4 9.2 7 4.9 12 4.9s8.6 4.3 9.6 7.1c-1 2.8-4.6 7.1-9.6 7.1S3.4 14.8 2.4 12z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
        )}
      </button>
    </div>
  );
}
