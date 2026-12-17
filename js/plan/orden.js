// Orden de la lista del día (lógica pura, se prueba en Node).
// - La lista sigue al día: las que tienen hora van en su hora y las
//   demás llenan los huecos en el orden que David les dio (como en el
//   horario). Las hechas al final.
// - Al reordenar a mano solo cuentan las "flotantes" (sin hora ni
//   hechas): las de hora se acomodan solas.
import { proyectar } from '../horario/proyeccion.js?v=26';
import { resuelta } from './listas.js?v=26';

export const flotante = (i) => !resuelta(i) && !i.hora;

const PASO = 1000; // separación al poner un orden nuevo

// items: los del día (como salen de delDia). ahora: minuto actual si
// es hoy, o null.
export function comoElDia(items, fecha, ahora = null) {
  const pendientes = items.filter((i) => !resuelta(i));
  const { bloques } = proyectar(pendientes, { fecha, ahora });
  const ini = new Map();
  for (const b of bloques) {
    const id = b.item.id;
    if (b.tipo !== 'traslado' && !ini.has(id)) ini.set(id, b.ini);
  }
  const lugar = (i) => ini.get(i.id) ?? Infinity; // lo que no cabe, al final
  const ordenadas = pendientes
    .map((i, k) => ({ i, k }))
    .sort((a, b) => lugar(a.i) - lugar(b.i) || a.k - b.k)
    .map((x) => x.i);
  return [...ordenadas, ...items.filter(resuelta)];
}

// Meter `item` en la posición `pos` de `vista` (como se ve, sin él).
// Regresa Map(id → orden) con lo que hay que guardar (casi siempre
// solo él; si hay empate, se renumeran las flotantes del día).
// cuenta(i): cuáles cuentan (en el día, las flotantes; en un grupo
// del backlog, todas).
export function nuevoOrden(item, vista, pos, cuenta = flotante) {
  const antes = vista.slice(0, pos).filter(cuenta);
  const despues = vista.slice(pos).filter(cuenta);
  const a = antes.at(-1)?.orden ?? null;
  const d = despues[0]?.orden ?? null;
  let orden = null;
  if (a === null && d === null) return new Map();
  if (a === null) orden = d - PASO;
  else if (d === null) orden = a + PASO;
  else if (d - a > 0.001) orden = (a + d) / 2;
  if (orden !== null) {
    return orden === item.orden ? new Map() : new Map([[item.id, orden]]);
  }
  const todas = [...antes, item, ...despues];
  const base = Math.min(...todas.map((i) => i.orden ?? 0));
  return new Map(todas.map((i, k) => [i.id, base + k * PASO]));
}
