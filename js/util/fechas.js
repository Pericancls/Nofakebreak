// Fechas como texto 'AAAA-MM-DD' en hora local (nunca UTC:
// toISOString() cambia de día en la noche de México).
const dos = (n) => String(n).padStart(2, '0');

export const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
export const DIAS_LARGOS = [
  'domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado',
];
export const MESES = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun',
  'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
];

export function aTexto(d) {
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

export function aFecha(t) {
  const [a, m, d] = t.split('-').map(Number);
  return new Date(a, m - 1, d);
}

export const hoy = () => aTexto(new Date());

export function sumarDias(t, n) {
  const d = aFecha(t);
  d.setDate(d.getDate() + n);
  return aTexto(d);
}

// mes: 0 = enero
export const diasDelMes = (anio, mes) => new Date(anio, mes + 1, 0).getDate();

// "Hoy", "Mañana", "Ayer" o "vie 5 dic".
export function etiqueta(t, hoyT = hoy()) {
  if (t === hoyT) return 'Hoy';
  if (t === sumarDias(hoyT, 1)) return 'Mañana';
  if (t === sumarDias(hoyT, -1)) return 'Ayer';
  const d = aFecha(t);
  return `${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]}`;
}

// "jueves 4 dic"
export function titulo(t) {
  const d = aFecha(t);
  return `${DIAS_LARGOS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]}`;
}
