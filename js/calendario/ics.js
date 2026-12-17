// "Agregar al Calendario" (lógica pura): arma el .ics de una
// actividad con hora. Alarma 30 min antes (o al salir, si es 🚗).
// Recurrentes con RRULE y SIN UNTIL (Outlook rechaza UNTIL 9999).
import { aFecha } from '../util/fechas.js?v=20';
import { duracionDe, TRASLADO } from '../horario/proyeccion.js?v=20';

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

// Un VEVENT (líneas) de una actividad con hora; null si no tiene.
// uid: id del evento; rr: regla RRULE (o null); ✓ si ya está hecha;
// 💤 si es día de descanso.
export function evento(item, { uid = item.id, rr = null, ahora = Date.now() } = {}) {
  if (!item.hora || !item.fecha) return null;
  const [h, m] = item.hora.split(':').map(Number);
  const ini = h * 60 + m;
  const antes = 30 + (item.traslado ? TRASLADO : 0);
  const notas = (item.pasos || []).map((p, i) => `${i + 1}. ${p}`).join('\n');
  const marca = item.hecha ? '✓ ' : item.descanso ? '💤 ' : '';
  const nombre = `${marca}${item.nombre ?? ''}`;
  const lineas = [
    'BEGIN:VEVENT',
    `UID:${uid}@nofakebreak`,
    `DTSTAMP:${utc(ahora)}`,
    `DTSTART:${local(item.fecha, ini)}`,
    `DTEND:${local(item.fecha, ini + duracionDe(item))}`,
    `SUMMARY:${limpio(nombre)}`,
  ];
  if (rr) lineas.push(`RRULE:${rr}`);
  if (notas) lineas.push(`DESCRIPTION:${limpio(notas)}`);
  lineas.push('BEGIN:VALARM', 'ACTION:DISPLAY',
    `DESCRIPTION:${limpio(item.nombre)}`, `TRIGGER:-PT${antes}M`,
    'END:VALARM', 'END:VEVENT');
  return lineas;
}

// Envuelve eventos en un VCALENDAR (líneas con CRLF).
export function calendario(eventos, extra = []) {
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nofakebreak//ES',
    'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', ...extra,
    ...eventos.flat(), 'END:VCALENDAR',
  ].join('\r\n') + '\r\n';
}

// item: { id, nombre, fecha, hora, duracion, rapida, traslado, regla,
// rec, pasos }. Regresa el texto del .ics o null si no tiene hora.
// (Botón 📅 del editor: una sola; 🔁 con su RRULE.)
export function ics(item, ahora = Date.now()) {
  const rr = item.rec ? rrule(item.regla) : null;
  const ev = evento(item, { uid: item.rec || item.id, rr, ahora });
  return ev && calendario([ev]);
}
