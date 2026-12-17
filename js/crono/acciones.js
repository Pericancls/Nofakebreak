// Lo que cambia los bloques de tiempo ya registrados (Registro y lo
// hecho en el horario). Todo pasa por nucleo/datos.js.
// Un bloque: { actividad, nombre, fecha, inicio, fin }.
import { guardar } from '../nucleo/datos.js?v=24';
import { corriendo } from './tiempo.js?v=24';

const COL = 'bloques';

// Cierra lo que quedó abierto de esa actividad (al palomearla).
export function detener(actividad, bloques) {
  for (const b of corriendo(bloques)) {
    if (b.actividad === actividad) guardar(COL, b.id, { fin: Date.now() });
  }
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
