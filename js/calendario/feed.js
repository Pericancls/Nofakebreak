// Calendario suscrito (lógica pura; la usa robot/calendario.mjs):
// todas las actividades con hora, de 30 días atrás a 120 adelante,
// como en el Planear (🔁 una por día, ya con lo movido o borrado).
import { delDia } from '../plan/listas.js?v=16';
import { sumarDias } from '../util/fechas.js?v=16';
import { evento, calendario } from './ics.js?v=16';

export const ATRAS = 30;
export const ADELANTE = 120;

// Primer y último día que entran en el calendario.
export const ventana = (hoyT) =>
  [sumarDias(hoyT, -ATRAS), sumarDias(hoyT, ADELANTE)];

// datos = { actividades, plantillas: Map } (como en el Planear).
export function feed(datos, hoyT, ahora = Date.now()) {
  const [inicio, fin] = ventana(hoyT);
  const eventos = [];
  for (let f = inicio; f <= fin; f = sumarDias(f, 1)) {
    // Con `inicio` como "hoy", las 🔁 también salen en días pasados.
    for (const item of delDia(f, datos, inicio)) {
      const ev = evento(item, { ahora });
      if (ev) eventos.push(ev);
    }
  }
  return calendario(eventos, [
    'X-WR-CALNAME:Nofakebreak',
    'X-WR-TIMEZONE:America/Mexico_City',
    'REFRESH-INTERVAL;VALUE=DURATION:PT15M',
    'X-PUBLISHED-TTL:PT15M',
  ]);
}
