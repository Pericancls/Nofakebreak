// Lo que cambia datos del cronómetro. Todo pasa por nucleo/datos.js.
// Un bloque por cada tramo de trabajo: { actividad, nombre, fecha,
// inicio, fin }. fin null = corriendo.
import { guardar, nuevoId } from '../nucleo/datos.js?v=4';
import { hoy } from '../util/fechas.js?v=4';
import { crear, asegurar, palomear } from '../plan/acciones.js?v=4';
import { corriendo, MAX_A_LA_VEZ } from './tiempo.js?v=4';

const COL = 'bloques';

// Regresa 'ok', 'ya' (ya corría) o 'lleno' (ya hay 2).
export function empezar(item, bloques) {
  const abiertos = corriendo(bloques);
  if (abiertos.some((b) => b.actividad === item.id)) return 'ya';
  if (abiertos.length >= MAX_A_LA_VEZ) return 'lleno';
  asegurar(item);
  const ahora = Date.now();
  guardar(COL, nuevoId(), {
    actividad: item.id, nombre: item.nombre, fecha: hoy(),
    inicio: ahora, fin: null, creado: ahora,
  });
  return 'ok';
}

// La pausa es lo único que cierra un bloque.
export function pausar(bloque) {
  guardar(COL, bloque.id, { fin: Date.now() });
}

export function detener(actividad, bloques) {
  corriendo(bloques).filter((b) => b.actividad === actividad).forEach(pausar);
}

export function terminar(item, bloques) {
  detener(item.id, bloques);
  if (!item.hecha) palomear(item);
}

// Botón rápido: crea la actividad de hoy y arranca.
export function empezarRapido(rapido, bloques) {
  if (corriendo(bloques).length >= MAX_A_LA_VEZ) return 'lleno';
  const campos = { nombre: rapido.nombre, fecha: hoy(), duracion: rapido.duracion ?? null };
  const id = crear(campos);
  return empezar({ id, ...campos }, bloques);
}
