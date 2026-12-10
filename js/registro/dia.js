// Registro (lógica pura): lo que sí se hizo cada día, sacado de los
// bloques del cronómetro. Minutos desde las 0:00 del día.
import { aFecha, aTexto, sumarDias } from '../util/fechas.js?v=17';
import { ponerColumnas } from '../horario/proyeccion.js?v=17';

const MIN = 60_000;
const msDia = (fecha) => aFecha(fecha).getTime();
const vivos = (bloques) => bloques.filter((b) => !b.borrado && b.inicio);

// Tramos de `fecha`: [{ bloque, ini, fin, corre, col, cols }]
// (recortados a ese día; un bloque que pasa la medianoche sale en
// los dos días).
export function tramos(bloques, fecha, ahora) {
  const d0 = msDia(fecha);
  const d1 = msDia(sumarDias(fecha, 1));
  const lista = [];
  for (const b of vivos(bloques)) {
    const fin = b.fin ?? ahora;
    if (fin <= d0 || b.inicio >= d1) continue;
    const ini = Math.round((Math.max(b.inicio, d0) - d0) / MIN);
    const f = Math.round((Math.min(fin, d1) - d0) / MIN);
    lista.push({
      bloque: b, ini, fin: Math.max(f, ini + 1), corre: !b.fin,
      col: 0, cols: 1,
    });
  }
  ponerColumnas(lista);
  return lista;
}

// Minutos con algo corriendo (si van 2 a la vez, no cuenta doble).
export function minutos(lista) {
  let total = 0;
  let hasta = -1;
  for (const t of [...lista].sort((a, b) => a.ini - b.ini)) {
    const desde = Math.max(t.ini, hasta);
    if (t.fin > desde) total += t.fin - desde;
    hasta = Math.max(hasta, t.fin);
  }
  return total;
}

// Minutos registrados por día: Map('AAAA-MM-DD' → min).
export function porDia(bloques, ahora) {
  const dias = new Set();
  for (const b of vivos(bloques)) {
    let f = aTexto(new Date(b.inicio));
    const ultimo = aTexto(new Date(b.fin ?? ahora));
    for (let i = 0; i < 3 && f <= ultimo; i++, f = sumarDias(f, 1)) {
      dias.add(f);
    }
  }
  const r = new Map();
  for (const f of dias) r.set(f, minutos(tramos(bloques, f, ahora)));
  return r;
}

// Semanas del mes (lunes primero): [[fecha|null × 7], …]. mes: 0 = ene.
export function semanas(anio, mes) {
  const d = new Date(anio, mes, 1);
  const hueco = (d.getDay() + 6) % 7;
  const celdas = Array(hueco).fill(null);
  while (d.getMonth() === mes) {
    celdas.push(aTexto(d));
    d.setDate(d.getDate() + 1);
  }
  while (celdas.length % 7) celdas.push(null);
  const r = [];
  for (let i = 0; i < celdas.length; i += 7) r.push(celdas.slice(i, i + 7));
  return r;
}

// "1:05" o "25 min"
export const duracionTexto = (min) => (min >= 60
  ? `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')} h`
  : `${min} min`);

// "HH:MM" de un ms (para <input type=time>).
export function horaDe(ms) {
  const d = new Date(ms);
  const dos = (n) => String(n).padStart(2, '0');
  return `${dos(d.getHours())}:${dos(d.getMinutes())}`;
}

// Nuevas horas de un bloque. Solo cambia lo que se tocó (así no se
// pierden los segundos). Si el fin queda antes que el inicio, es del
// día siguiente. Regresa { campos } o { error }.
export function nuevasHoras(bloque, { inicio, fin }, ahora) {
  const fecha = aTexto(new Date(bloque.inicio));
  const enMs = (f, hhmm) => {
    const [h, m] = hhmm.split(':').map(Number);
    const d = aFecha(f);
    d.setHours(h, m, 0, 0);
    return d.getTime();
  };
  const campos = {};
  let ini = bloque.inicio;
  if (inicio !== horaDe(bloque.inicio)) ini = campos.inicio = enMs(fecha, inicio);
  let f = bloque.fin;
  if (bloque.fin && fin !== horaDe(bloque.fin)) {
    f = enMs(fecha, fin);
    if (f <= ini) f = enMs(sumarDias(fecha, 1), fin);
    campos.fin = f;
  } else if (bloque.fin && campos.inicio && f <= ini) {
    return { error: 'El inicio tiene que ser antes del fin.' };
  }
  if (ini > ahora || (f && f > ahora)) {
    return { error: 'No puede ser después de ahora.' };
  }
  if (f && f - ini > 16 * 60 * MIN) {
    return { error: 'Un bloque no puede durar más de 16 h.' };
  }
  return { campos };
}

// Registro de la v1 (v2/{uid}/historial/{fecha}) como bloques que solo
// se ven: { id, nombre, inicio, fin, v1: true }.
export function bloquesV1(historial = []) {
  return historial.filter((h) => !h.borrado).flatMap((h) =>
    (h.bloques || []).map((b, i) => ({ ...b, id: `v1-${h.id}-${i}`, v1: true })));
}

// Tiempo por actividad del día: [{ nombre, actividad, min }], la de
// más tiempo primero (un nombre = una actividad para el color).
export function porActividad(lista) {
  const m = new Map();
  for (const t of lista) {
    const n = t.bloque.nombre || 'Sin nombre';
    const x = m.get(n) || { nombre: n, actividad: t.bloque.actividad, min: 0 };
    x.min += t.fin - t.ini;
    m.set(n, x);
  }
  return [...m.values()].sort((a, b) => b.min - a.min);
}

// Desde qué hora se dibuja el día: 5:00, o antes si hubo algo antes.
export function inicioVista(lista) {
  const primero = Math.min(5 * 60, ...lista.map((t) => t.ini));
  return Math.floor(primero / 60) * 60;
}
