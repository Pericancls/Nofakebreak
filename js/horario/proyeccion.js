// Horario del día (lógica pura): dónde cae cada actividad.
// - Las que tienen hora van fijas.
// - Las que no tienen hora llenan los huecos desde max(ahora, INICIO),
//   en el orden de la lista, brincándose los bloques fijos.
// - 🚗 Traslado: 30 min antes (bloque rojo) y candado.
// - 🔒 Candado: solo hay choque si algo se encima con un candado.
// - Con el cronómetro (fase 4): lo que corre va desde que arrancó;
//   lo ya empezado se toma como adelantado y se acomoda como uno sin
//   hora, con lo que le falta. En los items: `corre` (ms en que
//   arrancó el bloque abierto) y `trabajado` (ms en total).
import { aTexto } from '../util/fechas.js?v=21';

export const INICIO = 6 * 60; // 6:00 am
export const FIN = 24 * 60; // medianoche
export const MADRUGADA = 30 * 60; // lo que se pasa llega hasta las 6:00
export const DURACION = 40; // min si no tiene duración
export const DURACION_RAPIDA = 15; // ⚡ sin duración
export const TRASLADO = 30; // min antes

export function aMin(hora) {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

export const aHora = (min) =>
  `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;

// Como reloj: pasada la medianoche vuelve a 0:00.
export const reloj = (min) => aHora(min % FIN);

export const duracionDe = (i) =>
  i.duracion || (i.rapida ? DURACION_RAPIDA : DURACION);

export const conCandado = (i) =>
  !!i.traslado || (i.candado ?? /traslado/i.test(i.nombre ?? ''));

// Minuto del día en que pasó `ms`, si fue en `fecha`.
function minutoEn(ms, fecha) {
  if (!ms) return null;
  const d = new Date(ms);
  return aTexto(d) === fecha ? d.getHours() * 60 + d.getMinutes() : null;
}

const encima = (a, b) => a.ini < b.fin && b.ini < a.fin;

// items: los del día (en orden). ahora: minuto actual si es hoy, o null.
// Regresa { bloques, fuera }:
//   bloque = { item, ini, fin, tipo, candado, choque, col, cols }
//   tipo: 'fijo' | 'hueco' | 'hecha' | 'traslado' | 'corriendo'
//   fuera = las que ya no caben (ni pasándose a la madrugada).
export function proyectar(todos, { fecha, ahora = null } = {}) {
  // 💤 Día de descanso: no ocupa tiempo.
  const items = todos.filter((i) => !i.descanso);
  const bloques = [];
  const fijos = [];
  const hoyAqui = ahora !== null;
  const empezada = (i) => hoyAqui && !i.hecha && (i.corre || i.trabajado > 0);
  for (const item of items.filter((i) => i.corre && empezada(i))) {
    const ini = minutoEn(item.corre, fecha) ?? ahora;
    const fin = Math.max(ahora + falta(item), ini + 5);
    const b = bloque(item, ini, fin - ini, 'corriendo');
    bloques.push(b);
    fijos.push(b);
  }
  for (const item of items.filter((i) => i.hora && !empezada(i))) {
    const ini = aMin(item.hora);
    const b = bloque(item, ini, duracionDe(item), 'fijo');
    bloques.push(b);
    if (!item.hecha) fijos.push(b);
    if (item.traslado) {
      const t = bloque(item, ini - TRASLADO, TRASLADO, 'traslado');
      t.candado = true;
      bloques.push(t);
      if (!item.hecha) fijos.push(t);
    }
  }
  // Hechas sin hora: terminan cuando se palomearon.
  for (const item of items.filter((i) => !i.hora && i.hecha)) {
    const m = minutoEn(item.hechaEn, fecha);
    if (m === null) continue;
    const dur = duracionDe(item);
    bloques.push(bloque(item, Math.max(0, m - dur), dur, 'hecha'));
  }
  const porLlenar = items.filter((i) => !i.hecha && !i.corre
    && (!i.hora || empezada(i)));
  const fuera = llenar(porLlenar, fijos, bloques, ahora);
  marcarChoques(fijos);
  ponerColumnas(bloques);
  return { bloques, fuera };
}

// Minutos que le faltan (lo ya trabajado se descuenta).
function falta(item) {
  const trabajado = Math.floor((item.trabajado || 0) / 60_000);
  return Math.max(0, duracionDe(item) - trabajado);
}

function bloque(item, ini, dur, tipo) {
  return {
    item, ini, fin: ini + dur, tipo,
    candado: tipo !== 'hecha' && conCandado(item),
    choque: false, col: 0, cols: 1,
  };
}

function llenar(lista, fijos, bloques, ahora) {
  const ocupado = [...fijos].sort((a, b) => a.ini - b.ini);
  let cursor = Math.max(INICIO, ahora === null ? 0 : Math.ceil(ahora / 5) * 5);
  const fuera = [];
  for (const item of lista) {
    const dur = Math.max(5, falta(item));
    let ini = cursor;
    for (const o of ocupado) {
      if (encima({ ini, fin: ini + dur }, o)) ini = o.fin;
    }
    if (ini + dur > MADRUGADA) {
      fuera.push(item);
      continue;
    }
    bloques.push(bloque(item, ini, dur, 'hueco'));
    cursor = ini + dur;
  }
  return fuera;
}

function marcarChoques(fijos) {
  for (let i = 0; i < fijos.length; i++) {
    for (let j = i + 1; j < fijos.length; j++) {
      const a = fijos[i];
      const b = fijos[j];
      if (a.item === b.item || !encima(a, b)) continue;
      if (a.candado || b.candado) a.choque = b.choque = true;
    }
  }
}

// Lo que se encima va lado a lado.
export function ponerColumnas(bloques) {
  bloques.sort((a, b) => a.ini - b.ini || b.fin - a.fin);
  let grupo = [];
  let finGrupo = -Infinity;
  const cerrar = () => {
    const cols = Math.max(0, ...grupo.map((b) => b.col)) + 1;
    grupo.forEach((b) => { b.cols = cols; });
  };
  for (const b of bloques) {
    if (b.ini >= finGrupo && grupo.length) {
      cerrar();
      grupo = [];
    }
    const usadas = new Set(grupo.filter((g) => g.fin > b.ini).map((g) => g.col));
    let col = 0;
    while (usadas.has(col)) col++;
    b.col = col;
    grupo.push(b);
    finGrupo = Math.max(finGrupo, b.fin);
  }
  if (grupo.length) cerrar();
}
