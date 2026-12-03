import Link from 'next/link';
import { sitio } from '@/lib/datos';
import PortadaFundido from '@/components/PortadaFundido';
import styles from './inicio.module.css';

export default function Inicio() {
  const { portada } = sitio;

  return (
    <>
      {/* Portada a pantalla completa, con el menú encima */}
      <section className={`${styles.portada} ${portada.tema === 'claro' ? styles.claro : ''}`}>
        <PortadaFundido imagenes={portada.imagenes} segundos={portada.segundosPorImagen} />
        <div className={styles.portadaVelo} />
        <div className={`${styles.portadaTexto} ${portada.alineacion === 'izquierda' ? styles.izquierda : ''}`}>
          {portada.antetitulo && <p className={styles.portadaAntetitulo}>{portada.antetitulo}</p>}
          {portada.titulo ? <h1>{portada.titulo}</h1> : <h1 className="sr-only">Zenit</h1>}
          <Link href={portada.boton.enlace} className={portada.tema === 'claro' ? 'boton' : 'boton boton--blanco'}>{portada.boton.texto}</Link>
        </div>
      </section>
    </>
  );
}
