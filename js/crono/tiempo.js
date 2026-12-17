// Tiempo registrado (lógica pura). Se guarda en bloques:
// { actividad, nombre, fecha, inicio (ms), fin (ms o null) }.
// fin null = quedó abierto (del cronómetro, que ya se quitó: 17 dic
// 2026). Palomear la actividad lo cierra.

const vivos = (bloques) => bloques.filter((b) => !b.borrado);

// Bloques abiertos, el más viejo primero.
export const corriendo = (bloques) => vivos(bloques)
  .filter((b) => !b.fin).sort((a, b) => a.inicio - b.inicio);

// ms trabajados en una actividad (todos sus bloques).
export function transcurrido(bloques, actividad, ahora) {
  return vivos(bloques)
    .filter((b) => b.actividad === actividad)
    .reduce((s, b) => s + Math.max(0, (b.fin ?? ahora) - b.inicio), 0);
}

// La actividad con su tiempo: trabajado (ms) y corre (ms en que
// arrancó su bloque abierto, o null). Para la lista y el horario.
export function conTiempo(item, bloques, ahora) {
  const abierto = corriendo(bloques).find((b) => b.actividad === item.id);
  return {
    ...item,
    trabajado: transcurrido(bloques, item.id, ahora),
    corre: abierto ? abierto.inicio : null,
  };
}
