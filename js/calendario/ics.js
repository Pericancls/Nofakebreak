// "Agregar al Calendario" (lógica pura): arma el .ics de una
// actividad con hora. Alarma 30 min antes (o al salir, si es 🚗).
// Recurrentes con RRULE y SIN UNTIL (Outlook rechaza UNTIL 9999).
import { aFecha } from '../util/fechas.js?v=10';
import { duracionDe, TRASLADO } from '../horario/proyeccion.js?v=10';

const DIAS_RR = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const dos = (n) => String(n).padStart(2, '0');

// Hora local "flotante" (el calendario la toma como hora local).
function local(fecha, min) {
  const d = aFecha(fecha);
  d.setMinutes(min);
  return `${d.getFullYear()}${dos(d.getMonth() + 1)}${dos(d.getDate())}`
    + `T${dos(d.getHours())}${dos(d.getMinutes())}00`;
}

function utc(ms) {
  return new Date(ms).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
}

// Texto seguro para el .ics.
const limpio = (t) => String(t ?? '').replace(/\\/g, '\\\\')
  .replace(/[,;]/g, (c) => `\\${c}`).replace(/\r?\n/g, '\\n');

export function rrule(regla) {
  if (!regla) return null;
  if (regla.tipo === 'semana') {
    const dias = (regla.dias || []).map((d) => DIAS_RR[d]).join(',');
    return dias ? `FREQ=WEEKLY;BYDAY=${dias}` : null;
  }
  if (regla.tipo === 'mes') {
    return `FREQ=MONTHLY;BYMONTHDAY=${regla.dia >= 31 ? -1 : regla.dia}`;
  }
  if (regla.tipo === 'nesimo') {
    return `FREQ=MONTHLY;BYDAY=${regla.n}${DIAS_RR[regla.dia]}`;
  }
  return null;
}

// item: { id, nombre, fecha, hora, duracion, rapida, traslado, regla,
// rec, pasos }. Regresa el texto del .ics o null si no tiene hora.
export function ics(item, ahora = Date.now()) {
  if (!item.hora || !item.fecha) return null;
  const [h, m] = item.hora.split(':').map(Number);
  const ini = h * 60 + m;
  const antes = 30 + (item.traslado ? TRASLADO : 0);
  const rr = item.rec ? rrule(item.regla) : null;
  const notas = (item.pasos || []).map((p, i) => `${i + 1}. ${p}`).join('\n');
  const lineas = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nofakebreak//ES',
    'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${item.rec || item.id}@nofakebreak`,
    `DTSTAMP:${utc(ahora)}`,
    `DTSTART:${local(item.fecha, ini)}`,
    `DTEND:${local(item.fecha, ini + duracionDe(item))}`,
    `SUMMARY:${limpio(item.nombre)}`,
  ];
  if (rr) lineas.push(`RRULE:${rr}`);
  if (notas) lineas.push(`DESCRIPTION:${limpio(notas)}`);
  lineas.push('BEGIN:VALARM', 'ACTION:DISPLAY',
    `DESCRIPTION:${limpio(item.nombre)}`, `TRIGGER:-PT${antes}M`,
    'END:VALARM', 'END:VEVENT', 'END:VCALENDAR');
  return lineas.join('\r\n') + '\r\n';
}
