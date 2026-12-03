import Image from 'next/image';
import BotonWhatsApp from '@/components/BotonWhatsApp';
import { sitio } from '@/lib/datos';
import styles from './nosotros.module.css';

export const metadata = { title: 'Nosotros' };

// Texto provisional: reemplazar con la historia real de Zenit.
export default function Nosotros() {
  return (
    <>
      <section className={styles.cabecera}>
        <div className="contenedor">
          <p className="antetitulo">Nosotros</p>
          <h1>{sitio.bannerMarca.titulo}</h1>
        </div>
      </section>

      <section className={`contenedor ${styles.historia}`}>
        <div className={styles.imagen}>
          <Image src={sitio.bannerMarca.imagen} alt="" fill sizes="(max-width: 800px) 100vw, 50vw" />
        </div>
        <div className={styles.texto}>
          <p>{sitio.bannerMarca.texto}</p>
          <p className={styles.pendiente}>
            Aquí irá la historia de Zenit: cómo nació, qué la hace diferente y qué la hace especial.
          </p>
        </div>
      </section>

      <section id="contacto" className={styles.contacto}>
        <div className="contenedor">
          <p className="antetitulo">Contacto</p>
          <h2>¿Buscas una pieza en especial?</h2>
          <p>Escríbenos y te ayudamos a encontrarla.</p>
          <BotonWhatsApp mensaje="Hola, quiero más información sobre las joyas de Zenit." />
        </div>
      </section>
    </>
  );
}
