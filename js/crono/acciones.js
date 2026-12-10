// Lo que cambia datos del cronómetro. Todo pasa por nucleo/datos.js.
// Un bloque por cada tramo de trabajo: { actividad, nombre, fecha,
// inicio, fin }. fin null = corriendo.
import { guardar, nuevoId } from '../nucleo/datos.js?v=15';
import { hoy } from '../util/fechas.js?v=15';
import { crear, asegurar, palomear } from '../plan/acciones.js?v=15';
import { corriendo, MAX_A_LA_VEZ } from './tiempo.js?v=15';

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

// ＋ Botón rápido de registro: algo que YA se hizo. Queda hecho,
// terminando ahora, con su duración de siempre (luego se arrastra).
export function registrarRapido(rapido, ahora = Date.now()) {
  const dur = rapido.duracion || 15;
  const nombre = rapido.nombre;
  const id = crear({
    nombre, fecha: hoy(), duracion: dur, hecha: true, hechaEn: ahora,
  });
  guardar(COL, nuevoId(), {
    actividad: id, nombre, fecha: hoy(), inicio: ahora - dur * 60_000,
    fin: ahora, creado: ahora,
  });
  return id;
}

// Mueve en el tiempo lo ya hecho de una actividad: sus bloques
// cerrados y la hora en que se palomeó.
export function moverRegistro(item, bloques, deltaMin) {
  const d = deltaMin * 60_000;
  for (const b of bloques) {
    if (b.borrado || b.actividad !== item.id || !b.fin) continue;
    guardar(COL, b.id, { inicio: b.inicio + d, fin: b.fin + d });
  }
  if (item.hechaEn) guardar('actividades', item.id, { hechaEn: item.hechaEn + d });
}

// Mueve un solo bloque; si era el final de algo palomeado, también
// mueve la hora en que se palomeó.
export function moverBloque(bloque, actividad, deltaMin) {
  const d = deltaMin * 60_000;
  guardar(COL, bloque.id, { inicio: bloque.inicio + d, fin: bloque.fin + d });
  if (actividad?.hechaEn && Math.abs(actividad.hechaEn - bloque.fin) < 120_000) {
    guardar('actividades', actividad.id, { hechaEn: actividad.hechaEn + d });
  }
}
