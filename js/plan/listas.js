// Arma las listas que se ven (lógica pura, sin pantalla ni Firebase).
//
// `datos` = { actividades: [...docs], plantillas: Map(id → doc) }
// - Actividad: { nombre, fecha ('AAAA-MM-DD' o null = backlog), rapida,
//   hora, duracion, pasos, hecha, movidas, orden, borrado }.
// - Repetición 🔁: una plantilla en `recurrentes` + su regla. Sus días
//   se muestran "virtuales" (sin documento) hasta que se tocan; al
//   tocarlos se crea la actividad con id `${rec}_${fecha}` y campos
//   { rec, instancia }. Nombre, hora, duración y pasos salen siempre
//   de la plantilla.
import { cumple } from './reglas.js?v=2';

export const CAMPOS_PLANTILLA = ['nombre', 'rapida', 'hora', 'duracion', 'pasos'];

export const idInstancia = (rec, fecha) => `${rec}_${fecha}`;

function deLaPlantilla(t) {
  const r = { regla: t.regla };
  for (const k of CAMPOS_PLANTILLA) r[k] = t[k];
  return r;
}

export function combinar(a, plantillas) {
  const t = a.rec ? plantillas.get(a.rec) : null;
  return t ? { ...a, ...deLaPlantilla(t) } : { ...a };
}

function virtual(t, fecha) {
  return {
    id: idInstancia(t.id, fecha),
    virtual: true,
    rec: t.id,
    instancia: fecha,
    fecha,
    hecha: false,
    movidas: 0,
    orden: t.orden ?? t.creado ?? 0,
    ...deLaPlantilla(t),
  };
}

// Pendientes primero (en su orden), hechas al final.
function ordenar(items) {
  return items.sort((a, b) =>
    (!!a.hecha - !!b.hecha) || ((a.orden ?? 0) - (b.orden ?? 0)));
}

const vivas = (datos) => datos.actividades.filter((a) => !a.borrado);

export function delDia(fecha, datos, hoyT) {
  const items = vivas(datos)
    .filter((a) => a.fecha === fecha)
    .map((a) => combinar(a, datos.plantillas));
  // Las repeticiones solo se proyectan de hoy en adelante.
  if (fecha >= hoyT) {
    const usadas = new Set(datos.actividades
      .filter((a) => a.rec).map((a) => `${a.rec}|${a.instancia}`));
    for (const t of datos.plantillas.values()) {
      if (t.borrado || (t.desde && fecha < t.desde)) continue;
      if (usadas.has(`${t.id}|${fecha}`) || !cumple(t.regla, fecha)) continue;
      items.push(virtual(t, fecha));
    }
  }
  return ordenar(items);
}

export function backlog(datos) {
  return ordenar(vivas(datos)
    .filter((a) => !a.fecha && !a.hecha)
    .map((a) => combinar(a, datos.plantillas)));
}

// Días pasados que no se hicieron (no se mueven solas a hoy).
export function atrasadas(datos, hoyT) {
  return vivas(datos)
    .filter((a) => a.fecha && a.fecha < hoyT && !a.hecha)
    .map((a) => combinar(a, datos.plantillas))
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.orden - b.orden);
}

export const pendientes = (items) => items.filter((i) => !i.hecha).length;
