// Qué avisos tocan ahora (lógica pura; la usa el robot de
// robot/avisos.mjs cada ~5 min). Dos tipos:
// 1. 30 min antes de cada actividad con hora (🚗: antes de salir).
// 2. Si lleva un rato sin nada corriendo: 6:00–22:30, lun–sáb,
//    máximo 1 por hora. No avisa si hay algo con hora en curso.
// `enviados`: Set de ids ya mandados hoy (no se repiten).
import { aTexto } from '../util/fechas.js?v=26';
import { delDia } from '../plan/listas.js?v=26';
import { aMin, duracionDe, TRASLADO } from '../horario/proyeccion.js?v=26';
import { corriendo } from '../crono/tiempo.js?v=26';

export const ANTES = 30; // min
const HOLGURA = 5; // el robot puede tardar: avisa de 35 a -5 min
export const SIN_NADA = 45; // min sin nada corriendo
const DESDE = 6 * 60;
const HASTA = 22 * 60 + 30;

const minDe = (d) => d.getHours() * 60 + d.getMinutes();

// datos = { actividades, plantillas (Map), bloques }. ahora: Date.
export function cuales(datos, enviados, ahora) {
  const fecha = aTexto(ahora);
  const m = minDe(ahora);
  const items = delDia(fecha, datos, fecha);
  const r = [...conHora(items, fecha, m), ...sinNada(items, datos, fecha, ahora)];
  return r.filter((a) => !enviados.has(a.id));
}

function conHora(items, fecha, m) {
  const r = [];
  for (const i of items) {
    if (!i.hora || i.hecha || i.descanso) continue;
    const ini = aMin(i.hora) - (i.traslado ? TRASLADO : 0);
    const faltan = ini - m;
    if (faltan > ANTES + HOLGURA || faltan <= -HOLGURA) continue;
    const cuando = faltan > 0 ? `en ${faltan} min` : 'ya';
    r.push({
      id: `hora_${i.id}_${i.hora}`.replace(/\//g, '-'),
      fecha,
      titulo: i.traslado ? `🚗 Sal ${cuando}: ${i.nombre}` : `${i.nombre} · ${cuando}`,
      cuerpo: `A las ${i.hora}${i.traslado ? ' (30 min de traslado)' : ''}`,
    });
  }
  return r;
}

function sinNada(items, datos, fecha, ahora) {
  const m = minDe(ahora);
  const dia = ahora.getDay();
  if (dia === 0 || m < DESDE || m > HASTA) return [];
  if (corriendo(datos.bloques).length) return [];
  const enCurso = items.some((i) => i.hora && !i.descanso && aMin(i.hora) <= m
    && m < aMin(i.hora) + duracionDe(i));
  if (enCurso) return [];
  // Lo último que pasó hoy: un bloque que terminó o algo palomeado.
  const hoy0 = new Date(ahora);
  hoy0.setHours(0, DESDE, 0, 0);
  let ultimo = hoy0.getTime();
  for (const b of datos.bloques) {
    if (!b.borrado && b.fin && b.fin > ultimo) ultimo = b.fin;
  }
  for (const i of items) if (i.hechaEn > ultimo) ultimo = i.hechaEn;
  const min = Math.floor((ahora.getTime() - ultimo) / 60_000);
  if (min < SIN_NADA) return [];
  const sigue = items.find((i) => !i.hecha && !i.descanso);
  return [{
    id: `nada_${fecha}_${ahora.getHours()}`,
    fecha,
    titulo: `${min >= 60 ? `${Math.floor(min / 60)} h` : `${min} min`} sin nada corriendo`,
    cuerpo: sigue ? `¿Le sigues? ${sigue.nombre}` : '¿Qué sigue?',
  }];
}
