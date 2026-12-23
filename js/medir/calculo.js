// Medir (lógica pura): los números de la revisión semanal. Todo sale
// solo de lo que ya se guarda (sin botones extra). Solo datos de la
// v2: el registro viejo (historial) no cuenta.
import { aTexto, aFecha, sumarDias } from '../util/fechas.js?v=32';
import { cumple } from '../plan/reglas.js?v=32';
import { combinar } from '../plan/listas.js?v=32';
import { tramos, minutos } from '../registro/dia.js?v=32';

export const DESDE = 5 * 60; // tiempo registrado: 5:00–23:00
export const HASTA = 23 * 60;
export const DESGLOSAR = 3; // movida 3+ veces → candidata a pasos

const vivas = (datos) => datos.actividades.filter((a) => !a.borrado);

// Lunes de la semana de `fecha`.
export function lunes(fecha) {
  const d = aFecha(fecha);
  return sumarDias(fecha, -((d.getDay() + 6) % 7));
}

export const semana = (fecha) =>
  Array.from({ length: 7 }, (_, i) => sumarDias(lunes(fecha), i));

// Planeadas y hechas del día. Las 🔁 que nunca se tocaron también
// cuentan como planeadas (no hechas). El 💤 descanso no cuenta.
export function planDelDia(fecha, datos) {
  const items = vivas(datos).filter((a) => a.fecha === fecha && !a.descanso)
    .map((a) => combinar(a, datos.plantillas));
  const usadas = new Set(datos.actividades.filter((a) => a.rec)
    .map((a) => `${a.rec}|${a.instancia}`));
  for (const t of datos.plantillas.values()) {
    const creada = t.creado ? aTexto(new Date(t.creado)) : '';
    if (t.borrado || (t.desde && fecha < t.desde) || fecha < creada) continue;
    if (usadas.has(`${t.id}|${fecha}`) || !cumple(t.regla, fecha)) continue;
    items.push({ nombre: t.nombre, hecha: false });
  }
  return { planeadas: items.length, hechas: items.filter((i) => i.hecha).length };
}

// Minutos con algo corriendo entre 5:00 y 23:00.
export function registrado(fecha, bloques, ahora) {
  const l = tramos(bloques, fecha, ahora).map((t) => ({
    ini: Math.max(t.ini, DESDE), fin: Math.min(t.fin, HASTA),
  })).filter((t) => t.fin > t.ini);
  return minutos(l);
}

// Hora de dormir: fin de lo último que hizo ese día (min desde las
// 0:00; pasada la medianoche da > 1440). null si no hay nada.
export function dormir(fecha, datos) {
  const d0 = aFecha(fecha).getTime();
  let fin = null;
  for (const b of datos.bloques) {
    if (b.borrado || !b.fin || aTexto(new Date(b.inicio)) !== fecha) continue;
    if (fin === null || b.fin > fin) fin = b.fin;
  }
  for (const a of vivas(datos)) {
    if (a.fecha === fecha && a.hecha && a.hechaEn > (fin ?? 0)
      && a.hechaEn - d0 < 30 * 3_600_000) fin = a.hechaEn;
  }
  return fin === null ? null : Math.round((fin - d0) / 60_000);
}

// ¿Hizo ejercicio? Un bloque o una actividad hecha que se llame así
// o que sea de la categoría "Ejercicio" (CrossFit, correr…).
const EJ = /ejercicio/i;
export const esEjercicio = (a) => !!a && (EJ.test(a.nombre ?? '')
  || a.categoria?.trim().toLowerCase() === 'ejercicio');

// La actividad de un bloque (si es un día de 🔁 que no tiene
// documento, su plantilla: el id es `${rec}_${fecha}`).
function actividadDe(id, datos) {
  if (!id) return null;
  const a = datos.actividades.find((x) => x.id === id);
  if (a) return combinar(a, datos.plantillas);
  return datos.plantillas.get(id.slice(0, id.lastIndexOf('_')));
}

export function ejercicio(fecha, datos) {
  return datos.bloques.some((b) => !b.borrado
    && aTexto(new Date(b.inicio)) === fecha
    && (EJ.test(b.nombre ?? '') || esEjercicio(actividadDe(b.actividad, datos))))
    || vivas(datos).some((a) => a.fecha === fecha && a.hecha
      && esEjercicio(combinar(a, datos.plantillas)));
}

// Lo que más se movió (para desglosar en pasos).
export function masMovidas(datos, n = 5) {
  return vivas(datos).filter((a) => !a.hecha && (a.movidas || 0) > 0)
    .sort((a, b) => b.movidas - a.movidas).slice(0, n)
    .map((a) => ({ nombre: a.nombre, movidas: a.movidas,
      desglosar: a.movidas >= DESGLOSAR }));
}

// Hipótesis de los pasos: con pasos vs sin pasos (de lo que ya tuvo
// fecha hasta hoy o ya se hizo; ⚡ no cuentan).
export function hipotesisPasos(datos, hoyT) {
  const grupo = (con) => {
    const l = vivas(datos).map((a) => combinar(a, datos.plantillas))
      .filter((a) => !a.rapida && (a.hecha || (a.fecha && a.fecha <= hoyT))
        && (a.pasos?.length > 0) === con);
    const n = l.length;
    return {
      n,
      terminadas: n ? Math.round((l.filter((a) => a.hecha).length / n) * 100) : 0,
      movidas: n ? Math.round((l.reduce((s, a) => s + (a.movidas || 0), 0) / n) * 10) / 10 : 0,
    };
  };
  return { con: grupo(true), sin: grupo(false) };
}

// Backlog por categoría: [{ categoria, n }], la más grande primero.
export function backlogPorCategoria(datos) {
  const m = new Map();
  for (const a of vivas(datos)) {
    if (a.fecha || a.hecha) continue;
    const c = a.categoria?.trim() || 'Sin categoría';
    m.set(c, (m.get(c) || 0) + 1);
  }
  return [...m].map(([categoria, n]) => ({ categoria, n }))
    .sort((a, b) => b.n - a.n);
}

// Promedio de los valores que no son null.
export function promedio(valores) {
  const v = valores.filter((x) => x !== null && x !== undefined);
  return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null;
}

// Todo lo de una semana. Los días futuros van en null.
export function revision(fecha, datos, hoyT, ahora) {
  const dias = semana(fecha).map((f) => {
    const futuro = f > hoyT;
    const pasado = f < hoyT;
    const p = futuro ? null : planDelDia(f, datos);
    return {
      fecha: f,
      planeadas: p?.planeadas ?? null,
      hechas: p?.hechas ?? null,
      registrado: futuro ? null : registrado(f, datos.bloques, ahora),
      dormir: pasado ? dormir(f, datos) : null,
      ejercicio: futuro ? null : ejercicio(f, datos),
    };
  });
  return {
    dias,
    movidas: masMovidas(datos),
    pasos: hipotesisPasos(datos, hoyT),
    backlog: backlogPorCategoria(datos),
  };
}
