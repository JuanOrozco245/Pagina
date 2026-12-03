// Se vuelve a montar en cada cambio de página: da una entrada suave al contenido
// (por ejemplo, del inicio al catálogo) en vez de un salto brusco.
export default function Plantilla({ children }) {
  return <div className="transicion-pagina">{children}</div>;
}
