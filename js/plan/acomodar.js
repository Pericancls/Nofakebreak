// Acomodar las horas desde la lista (lógica pura, se prueba en Node).
// - ↺ Reacomodar: todas (menos 🔒 y lo que corre) a 30 min, una tras
//   otra en el orden de la lista desde "ahora" (otro día: 6:00),
//   brincándose lo que tiene candado. Lo que pasa de medianoche se
//   queda sin hora (sale en la madrugada, en otro tono).
// - Soltar en la lista: empieza donde termina la de arriba (hasta
//   arriba: donde empezaba la primera). Las de abajo con hora que se
//   enciman se recorren; las 🔒 no se mueven.
// Las horas van en minutos del día; ≥ FIN = no cabe (sin hora).
import {
  proyectar, conCandado, duracionDe, INICIO,
} from '../horario/proyeccion.js?v=23';
import { resuelta } from './listas.js?v=23';

export const RESET = 30; // min de cada una al reacomodar

// No se mueve: 🔒 candado (o 🚗) y lo que está corriendo.
export const fija = (i) => conCandado(i) || !!i.corre;

const desde = (ahora) =>
  Math.max(INICIO, ahora === null ? 0 : Math.ceil(ahora / 5) * 5);

// El primer minuto ≥ ini en que cabe `dur` sin encimarse con `fijos`.
function brincar(ini, dur, fijos) {
  let x = ini;
  for (const o of fijos) {
    if (x < o.fin && o.ini < x + dur) x = o.fin;
  }
  return x;
}

// Lo proyectado: { lugar: Map id → bloque, fijos: bloques que no se
// mueven (🔒, 🚗 y lo que corre), en orden }.
function plano(items, fecha, ahora) {
  const { bloques } = proyectar(items, { fecha, ahora });
  const lugar = new Map();
  for (const b of bloques) {
    if (b.tipo !== 'traslado' && !lugar.has(b.item.id)) lugar.set(b.item.id, b);
  }
  const fijos = bloques
    .filter((b) => b.tipo !== 'hecha' && (b.candado || b.tipo === 'corriendo'))
    .sort((a, b) => a.ini - b.ini);
  return { lugar, fijos };
}

// items: los del día en el orden de la lista.
// Regresa [{ item, hora, duracion }] de las que cambian.
export function reacomodar(items, { fecha, ahora = null }) {
  const pend = items.filter((i) => !resuelta(i));
  const { fijos } = plano(pend, fecha, ahora);
  let cursor = desde(ahora);
  const r = [];
  for (const item of pend) {
    if (fija(item)) continue;
    const ini = brincar(cursor, RESET, fijos);
    r.push({ item, hora: ini, duracion: RESET });
    cursor = ini + RESET;
  }
  return r;
}

// `item` cae en el lugar `pos` de `resto` (la lista como se ve, sin
// él). Regresa [{ item, hora }]: él y las de abajo que se recorren.
export function alSoltar(item, resto, pos, { fecha, ahora = null }) {
  const pend = resto.filter((i) => !resuelta(i));
  const p = Math.min(pos, pend.length);
  const { lugar, fijos } = plano(pend, fecha, ahora);
  const arriba = pend[p - 1];
  let ini = arriba ? lugar.get(arriba.id)?.fin : lugar.get(pend[0]?.id)?.ini;
  if (ini === undefined) ini = desde(ahora);
  if (ahora !== null) ini = Math.max(ini, desde(ahora));
  const r = [{ item, hora: ini }];
  let cursor = ini + duracionDe(item);
  for (const i of pend.slice(p)) {
    const b = lugar.get(i.id);
    if (!b || fija(i) || !i.hora) continue; // sin hora: se acomoda sola
    if (b.ini >= cursor) break; // ya no se encima: lo demás se queda
    const dur = duracionDe(i);
    const nuevo = brincar(cursor, dur, fijos);
    r.push({ item: i, hora: nuevo });
    cursor = nuevo + dur;
  }
  return r;
}
