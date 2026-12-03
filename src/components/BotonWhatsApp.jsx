import { enlaceWhatsApp } from '@/lib/datos';

// Si no hay número configurado en src/data/sitio.json, el botón lo indica en lugar de fallar en silencio.
export default function BotonWhatsApp({ mensaje, texto = 'Consultar por WhatsApp', claro = false }) {
  const enlace = enlaceWhatsApp(mensaje);
  if (!enlace) {
    return (
      <span className="boton boton--pendiente" title="Agrega el número en src/data/sitio.json">
        WhatsApp pendiente de configurar
      </span>
    );
  }
  return (
    <a
      className={`boton ${claro ? 'boton--claro' : ''}`}
      href={enlace}
      target="_blank"
      rel="noopener noreferrer"
    >
      {texto}
    </a>
  );
}
