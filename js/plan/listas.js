// Arma las listas que se ven (lógica pura, sin pantalla ni Firebase).
//
// `datos` = { actividades: [...docs], plantillas: Map(id → doc) }
// - Actividad: { nombre, fecha ('AAAA-MM-DD' o null = backlog), rapida,
//   hora, duracion, pasos, hecha, movidas, orden, borrado }.
// - Repetición 🔁: una plantilla en `recurrentes` + su regla. Sus días
//   se muestran "virtuales" (sin documento) hasta que se tocan; al
//   tocarlos se crea la actividad con id `${rec}_${fecha}` y campos
//   { rec, instancia }. Los CAMPOS_PLANTILLA salen siempre de la
//   plantilla, menos lo de `dia` ({ hora, duracion } solo de ese día:
//   lo pone acomodar desde la lista).
import { cumple } from './reglas.js?v=33';
import { OTROS } from './categorias.js?v=33';

export const CAMPOS_PLANTILLA = [
  'nombre', 'rapida', 'hora', 'duracion', 'pasos',
  'categoria', 'candado', 'traslado',
];

export const idInstancia = (rec, fecha) => `${rec}_${fecha}`;

function deLaPlantilla(t) {
  const r = { regla: t.regla };
  for (const k of CAMPOS_PLANTILLA) r[k] = t[k];
  return r;
}

export function combinar(a, plantillas) {
  const t = a.rec ? plantillas.get(a.rec) : null;
  if (!t) return { ...a };
  return { ...a, ...deLaPlantilla(t), ...(a.dia ?? {}) };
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

// Ya no está pendiente: hecha o 💤 día de descanso (no se hizo, pero
// vale).
export const resuelta = (i) => !!(i.hecha || i.descanso);

// Pendientes primero (en su orden), hechas al final.
function ordenar(items) {
  return items.sort((a, b) =>
    (resuelta(a) - resuelta(b)) || ((a.orden ?? 0) - (b.orden ?? 0)));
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

// ★ (para hacer esta semana) primero; luego en su orden.
export function backlog(datos) {
  return ordenar(vivas(datos)
    .filter((a) => !a.fecha && !a.hecha)
    .map((a) => combinar(a, datos.plantillas)))
    .sort((a, b) => !!b.estrella - !!a.estrella);
}

// Días pasados que no se hicieron (no se mueven solas a hoy).
export function atrasadas(datos, hoyT) {
  return vivas(datos)
    .filter((a) => a.fecha && a.fecha < hoyT && !resuelta(a))
    .map((a) => combinar(a, datos.plantillas))
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.orden - b.orden);
}

export const pendientes = (items) => items.filter((i) => !resuelta(i)).length;

export const SIN_CATEGORIA = 'Sin categoría';

// Grupos [{ categoria, items }]. Orden fijo: cuándo se creó la primera
// actividad de esa categoría (aunque ya no esté aquí); "Otros" y
// "Sin categoría" al final. `fijas`: categorías que salen aunque no tengan nada.
const catDe = (i) => i.categoria?.trim() || SIN_CATEGORIA;

function primeras(datos, items = []) {
  const primera = new Map();
  const todas = [...items, ...vivas(datos), ...datos.plantillas.values(),
    ...(datos.categorias ?? []).map((c) => ({ ...c, categoria: c.nombre }))];
  for (const a of todas) {
    if (a.borrado) continue;
    const c = catDe(a);
    const t = a.creado ?? a.orden ?? 0;
    if (!primera.has(c) || t < primera.get(c)) primera.set(c, t);
  }
  return primera;
}

// Categorías usadas (actividades y 🔁), en el orden de porCategoria.
export function usadasEnOrden(datos) {
  const primera = primeras(datos);
  primera.delete(SIN_CATEGORIA);
  return [...primera].sort((a, b) => a[1] - b[1]).map(([c]) => c);
}

export function porCategoria(items, datos, fijas = []) {
  const primera = primeras(datos, items);
  const grupos = new Map();
  for (const i of items) {
    const c = catDe(i);
    if (!grupos.has(c)) grupos.set(c, []);
    grupos.get(c).push(i);
  }
  // Las vacías después (en un empate gana el orden de la lista).
  for (const c of fijas) {
    if (!primera.has(c)) primera.set(c, Number.MAX_SAFE_INTEGER);
    if (!grupos.has(c)) grupos.set(c, []);
  }
  // "Otros" y "Sin categoría" al final.
  const fin = (g) => [OTROS, SIN_CATEGORIA].indexOf(g.categoria) + 1;
  return [...grupos]
    .map(([categoria, lista]) => ({ categoria, items: lista }))
    .sort((a, b) => fin(a) - fin(b)
      || primera.get(a.categoria) - primera.get(b.categoria));
}

// Todas las categorías usadas (para sugerirlas en el editor).
export function categorias(datos) {
  const todas = [...vivas(datos), ...datos.plantillas.values()]
    .filter((a) => !a.borrado)
    .map((a) => a.categoria?.trim()).filter(Boolean);
  return [...new Set(todas)].sort((a, b) => a.localeCompare(b, 'es'));
}
