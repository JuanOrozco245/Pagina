import Image from 'next/image';
import BotonWhatsApp from '@/components/BotonWhatsApp';
import styles from './nosotros.module.css';

export const metadata = {
  title: 'Nuestra historia',
  description: 'Zenit nació en 2026 del sueño de Juan y Davi: una joyería de oro 18k donde comprar se sienta cómodo, seguro y justo.',
};

const VALORES = [
  { numero: '01', titulo: 'Confianza', texto: 'Queremos que te sientas cómodo y seguro desde la primera pregunta hasta que la pieza llega a tus manos.' },
  { numero: '02', titulo: 'Precio justo', texto: 'Precios honestos y negociables. Hablamos contigo, sin letras pequeñas ni sorpresas.' },
  { numero: '03', titulo: 'Calidad', texto: 'Oro de 18 kilates y detalles cuidados uno a uno. La mejor calidad que podemos ofrecerte.' },
];

export default function Nosotros() {
  return (
    <>
      <section className={styles.cabecera}>
        <div className="contenedor">
          <p className="antetitulo">Nuestra historia</p>
          <h1>Un sueño que apunta a lo más alto</h1>
        </div>
      </section>

      <section className={`contenedor ${styles.historia}`}>
        <div className={styles.imagen}>
          <Image
            src="/imagenes/nosotros/taller-zenit.webp"
            alt="Manos de joyero revisando un anillo de oro junto a una pulsera y un anillo de compromiso"
            fill
            sizes="(max-width: 860px) 100vw, 45vw"
            priority
          />
        </div>
        <div className={styles.texto}>
          <p className={styles.entrada}>Zenit nace en 2026 de un sueño que Juan y Davi compartían: ir siempre más allá, nunca rendirse y hacer valer cada segundo de hoy para cosechar los frutos del mañana.</p>
          <p>
            Como pareja, siempre soñamos con crecer juntos y transformar nuestros esfuerzos en algo que nos apasionara. Queríamos
            construir un proyecto que no solo representara nuestro futuro, sino que también tuviera un significado especial en la
            vida de otras personas.
          </p>
          <p>
            Así descubrimos en la joyería una forma de hacer realidad ese sueño. Porque una pieza de oro es mucho más que un
            accesorio: guarda recuerdos, celebra momentos, representa promesas y cuenta historias que perduran en el tiempo.
          </p>
          <p>
            De esa visión compartida nació Zenit: una joyería donde la elegancia se encuentra con la confianza, donde un espacio en
            el que cada persona pueda encontrar una pieza que refleje su esencia y la acompañe en los momentos más especiales de su vida.
          </p>
          <p>
            Zenit es el resultado de nuestros sueños, nuestro esfuerzo y nuestra ilusión por crecer juntos. Hoy comenzamos a
            escribir esta historia y nos emociona que tú también formes parte de ella.
          </p>
          <p className={styles.firma}>Juan y Davi<span>Fundadores de Zenit</span></p>
        </div>
      </section>

      <section className={styles.valores}>
        <div className="contenedor">
          <p className="antetitulo">Lo que nos mueve</p>
          <ul>
            {VALORES.map((v) => (
              <li key={v.numero}>
                <span className={styles.numero}>{v.numero}</span>
                <h2>{v.titulo}</h2>
                <p>{v.texto}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`contenedor ${styles.nombre}`}>
        <p className="antetitulo">¿Por qué Zenit?</p>
        <p className={styles.cita}>
          El cenit es el punto más alto del cielo. Es hacia donde apuntamos: más alto en calidad, en confianza y en cada pieza que
          sale de nuestras manos.
        </p>
      </section>

      <section id="contacto" className={styles.contacto}>
        <div className="contenedor">
          <p className="antetitulo">Contacto</p>
          <h2>¿Buscas una pieza en especial?</h2>
          <p>Escríbenos por WhatsApp. Te asesoramos y conversamos el precio.</p>
          <BotonWhatsApp mensaje="Hola, quiero más información sobre las joyas de Zenit." texto="Escribir por WhatsApp" />
        </div>
      </section>
    </>
  );
}
