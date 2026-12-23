// 📅 Agendadas: lo pendiente de hoy en adelante, en orden de tiempo
// (lógica pura, se prueba en Node). La pantalla lo agrupa por
// categoría en el lugar del backlog.
import { delDia, resuelta } from './listas.js?v=33';
import { comoElDia } from './orden.js?v=33';
import { cumple } from './reglas.js?v=33';
import { sumarDias } from '../util/fechas.js?v=33';

const LEJOS = 366; // días que se busca la siguiente de una 🔁

// De una 🔁 solo sale la siguiente (si no, llenaría la lista).
// ahora: minuto actual (lo de hoy sin hora empieza ahí).
export function agendadas(datos, hoyT, ahora = null) {
  const fechas = new Set();
  const usadas = new Set();
  for (const a of datos.actividades) {
    if (a.rec) usadas.add(`${a.rec}|${a.instancia}`);
    if (!a.borrado && a.fecha >= hoyT) fechas.add(a.fecha);
  }
  for (const t of datos.plantillas.values()) {
    const f = t.borrado ? null : siguiente(t, hoyT, usadas);
    if (f) fechas.add(f);
  }
  const vistas = new Set(); // 🔁 que ya salieron
  const r = [];
  for (const f of [...fechas].sort()) {
    const dia = comoElDia(delDia(f, datos, hoyT), f,
      f === hoyT ? ahora : null);
    for (const i of dia) {
      if (resuelta(i) || vistas.has(i.rec)) continue;
      if (i.rec) vistas.add(i.rec);
      r.push(i);
    }
  }
  return r;
}

// Primer día de la 🔁 que no se ha tocado, de hoy en adelante.
function siguiente(t, hoyT, usadas) {
  let f = t.desde > hoyT ? t.desde : hoyT;
  for (let n = 0; n < LEJOS; n++, f = sumarDias(f, 1)) {
    if (cumple(t.regla, f) && !usadas.has(`${t.id}|${f}`)) return f;
  }
  return null;
}
