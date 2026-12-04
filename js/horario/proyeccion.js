// Horario del día (lógica pura): dónde cae cada actividad.
// - Las que tienen hora van fijas.
// - Las que no tienen hora llenan los huecos desde max(ahora, INICIO),
//   en el orden de la lista, brincándose los bloques fijos.
// - 🚗 Traslado: 30 min antes (bloque rojo) y candado.
// - 🔒 Candado: solo hay choque si algo se encima con un candado.
import { aTexto } from '../util/fechas.js?v=3';

export const INICIO = 6 * 60; // 6:00 am
export const FIN = 24 * 60; // medianoche
export const DURACION = 40; // min si no tiene duración
export const DURACION_RAPIDA = 15; // ⚡ sin duración
export const TRASLADO = 30; // min antes

export function aMin(hora) {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

export const aHora = (min) =>
  `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;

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
//   tipo: 'fijo' | 'hueco' | 'hecha' | 'traslado'
//   fuera = las que ya no caben antes de medianoche.
export function proyectar(items, { fecha, ahora = null } = {}) {
  const bloques = [];
  const fijos = [];
  for (const item of items.filter((i) => i.hora)) {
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
  const fuera = llenar(items, fijos, bloques, ahora);
  marcarChoques(fijos);
  ponerColumnas(bloques);
  return { bloques, fuera };
}

function bloque(item, ini, dur, tipo) {
  return {
    item, ini, fin: ini + dur, tipo,
    candado: tipo !== 'hecha' && conCandado(item),
    choque: false, col: 0, cols: 1,
  };
}

function llenar(items, fijos, bloques, ahora) {
  const ocupado = [...fijos].sort((a, b) => a.ini - b.ini);
  let cursor = Math.max(INICIO, ahora === null ? 0 : Math.ceil(ahora / 5) * 5);
  const fuera = [];
  for (const item of items.filter((i) => !i.hora && !i.hecha)) {
    const dur = duracionDe(item);
    let ini = cursor;
    for (const o of ocupado) {
      if (encima({ ini, fin: ini + dur }, o)) ini = o.fin;
    }
    if (ini + dur > FIN) {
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
function ponerColumnas(bloques) {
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
