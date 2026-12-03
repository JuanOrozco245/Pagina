import Link from 'next/link';

export default function NoEncontrada() {
  return (
    <section className="seccion" style={{ textAlign: 'center' }}>
      <div className="contenedor">
        <p className="antetitulo">Error 404</p>
        <h1 style={{ fontSize: 'clamp(40px, 6vw, 72px)', margin: '16px 0 28px' }}>
          Esta página no existe
        </h1>
        <Link href="/" className="boton">Volver al inicio</Link>
      </div>
    </section>
  );
}
