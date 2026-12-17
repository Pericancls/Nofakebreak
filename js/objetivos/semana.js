// 🎯 Objetivos de la semana y 🏃 contador de ejercicio (lógica pura).
// Un documento por semana: objetivos/{lunes} = { lista: [3 textos],
// meta (días de ejercicio) }. La semana va de lunes a domingo.
import { aFecha, sumarDias } from '../util/fechas.js?v=25';
import { lunes, semana, ejercicio } from '../medir/calculo.js?v=25';

export const CUANTOS = 3;
export const META = 5; // días de ejercicio a la semana (5 de 7)
export const DESCANSOS = 2; // 💤 días de descanso válidos a la semana

// Días de la semana de `fecha` marcados 💤 descanso (en una actividad
// de ejercicio). Dos el mismo día cuentan uno.
export function diasDescanso(fecha, datos) {
  const dias = new Set(semana(fecha));
  return new Set((datos.actividades ?? [])
    .filter((a) => !a.borrado && a.descanso && dias.has(a.fecha))
    .map((a) => a.fecha)).size;
}

// ¿Se puede marcar 💤 ese día? Solo DESCANSOS por semana (si ese día
// ya es de descanso, sí).
export function puedeDescansar(fecha, datos) {
  const yaEs = (datos.actividades ?? []).some((a) => !a.borrado
    && a.descanso && a.fecha === fecha);
  return yaEs || diasDescanso(fecha, datos) < DESCANSOS;
}

export function deLaSemana(objetivos, lunesT) {
  return (objetivos ?? []).find((o) => o.id === lunesT && !o.borrado) ?? null;
}

// Qué semana se edita: el domingo (cuando David planea la siguiente)
// la que viene; los demás días, la de hoy.
export function semanaAEditar(hoyT) {
  const l = lunes(hoyT);
  return aFecha(hoyT).getDay() === 0 ? sumarDias(l, 7) : l;
}

// Lo que se ve arriba: { lunes, lista (3 textos, '' si falta), meta,
// hechos (días con ejercicio hasta hoy), descansos (días 💤) }.
export function franja(hoyT, datos) {
  const l = lunes(hoyT);
  const o = deLaSemana(datos.objetivos, l);
  const lista = Array.from({ length: CUANTOS },
    (_, i) => (o?.lista?.[i] ?? '').trim());
  const hechos = semana(hoyT).filter((f) => f <= hoyT && ejercicio(f, datos))
    .length;
  return {
    lunes: l, lista, meta: o?.meta || META, hechos,
    descansos: diasDescanso(hoyT, datos),
  };
}
