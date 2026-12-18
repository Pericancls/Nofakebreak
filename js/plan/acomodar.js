// Acomodar las horas desde la lista (lógica pura, se prueba en Node).
// - ↺ Reset: todas (menos 🔒 y 🔁) SIN hora y a 30 min,
//   en el orden de la lista. Así se acomodan solas una tras otra desde
//   "ahora" (lo que pasa de medianoche, en la madrugada) y David les
//   vuelve a poner hora y estimado.
// - Soltar en la lista: empieza donde termina la de arriba (hasta
//   arriba: donde empezaba la primera). Si justo abajo hay una 🔒,
//   termina antes de ella. Las de abajo con hora que se enciman se
//   recorren; las 🔒 no se mueven.
// Las horas van en minutos del día; ≥ FIN = no cabe (sin hora).
import {
  proyectar, conCandado, duracionDe, INICIO,
} from '../horario/proyeccion.js?v=29';
import { resuelta } from './listas.js?v=29';

export const RESET = 30; // min de cada una al hacer reset

// No se mueve: 🔒 candado (o 🚗).
export const fija = (i) => conCandado(i);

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

// items: los del día en el orden de la lista. Regresa las que se
// resetean (en ese orden): pendientes, sin 🔒, sin 🔁 y sin correr.
export const paraReset = (items) => items.filter((i) => !resuelta(i)
  && !fija(i) && !i.rec);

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
  // Justo arriba de una 🔒: que termine cuando ella empieza.
  const abajo = pend[p] && lugar.get(pend[p].id);
  if (abajo && fija(pend[p]) && ini + duracionDe(item) > abajo.ini) {
    ini = Math.max(desde(ahora), abajo.ini - duracionDe(item));
  }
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
