// Ayudas compartidas del panel: pesos, fechas y periodos.

const formatoPesos = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
export const pesos = (n) => formatoPesos.format(Math.round(Number(n) || 0));
export const numero = (n) => new Intl.NumberFormat('es-CO').format(Math.round(Number(n) || 0));

export const fechaCorta = (f) =>
  new Date(f).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
export const fechaHora = (f) =>
  new Date(f).toLocaleString('es-CO', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

export const ESTADOS = {
  pendiente: { texto: 'Pendiente', tono: 'pocos' },
  pagado: { texto: 'Pagada', tono: 'disponible' },
  enviado: { texto: 'Enviada', tono: 'info' },
  entregado: { texto: 'Entregada', tono: 'disponible' },
  cancelado: { texto: 'Cancelada', tono: 'agotado' },
};

export const CANALES = {
  whatsapp: 'WhatsApp',
  presencial: 'En persona',
  redes: 'Redes sociales',
  tienda: 'Tienda en línea',
  otro: 'Otro',
};

const inicioDia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

// Periodos del tablero y del historial, en la hora del computador (Colombia).
export const PERIODOS = {
  hoy: 'Hoy',
  semana: 'Últimos 7 días',
  mes: 'Este mes',
  anio: 'Este año',
  todo: 'Todo',
};

export function rangoDe(periodo) {
  const ahora = new Date();
  const manana = new Date(inicioDia(ahora).getTime() + 86400000);
  switch (periodo) {
    case 'hoy': return { desde: inicioDia(ahora), hasta: manana };
    case 'semana': return { desde: new Date(manana.getTime() - 7 * 86400000), hasta: manana };
    case 'mes': return { desde: new Date(ahora.getFullYear(), ahora.getMonth(), 1), hasta: manana };
    case 'anio': return { desde: new Date(ahora.getFullYear(), 0, 1), hasta: manana };
    default: return { desde: new Date(2000, 0, 1), hasta: new Date(manana.getTime() + 365 * 86400000) };
  }
}

// Fecha "AAAA-MM-DD" en hora local (para comparar con lo que devuelve la base).
export const clave = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const METODOS = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia bancaria',
  nequi: 'Nequi',
  daviplata: 'Daviplata',
  tarjeta: 'Tarjeta',
  pasarela: 'Pago en línea',
  contraentrega: 'Contraentrega',
  otro: 'Otro',
};
