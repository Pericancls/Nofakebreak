// Cronómetro (lógica pura). El tiempo se guarda en bloques:
// { actividad, nombre, fecha, inicio (ms), fin (ms o null) }.
// fin null = está corriendo. Solo la pausa cierra un bloque.
// Al acabarse el tiempo sigue contando como +mm:ss (nunca pregunta).

export const MAX_A_LA_VEZ = 2;

const vivos = (bloques) => bloques.filter((b) => !b.borrado);

// Bloques corriendo, el más viejo primero.
export const corriendo = (bloques) => vivos(bloques)
  .filter((b) => !b.fin).sort((a, b) => a.inicio - b.inicio);

// ms trabajados en una actividad (todos sus bloques).
export function transcurrido(bloques, actividad, ahora) {
  return vivos(bloques)
    .filter((b) => b.actividad === actividad)
    .reduce((s, b) => s + Math.max(0, (b.fin ?? ahora) - b.inicio), 0);
}

const dos = (n) => String(n).padStart(2, '0');

export function reloj(ms) {
  const s = Math.floor(Math.max(0, ms) / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${dos(m)}:${dos(s % 60)}` : `${dos(m)}:${dos(s % 60)}`;
}

// Lo que muestra el reloj: cuenta hacia atrás si hay duración;
// al pasarse, +mm:ss. Sin duración, cuenta hacia arriba.
export function pantalla(ms, duracionMin) {
  if (!duracionMin) return { texto: reloj(ms), extra: false };
  const resta = duracionMin * 60_000 - ms;
  return resta > 0
    ? { texto: reloj(resta + 999), extra: false }
    : { texto: `+${reloj(-resta)}`, extra: true };
}

// ¿Ya hay que avisar que se acabó el tiempo?
export const seAcabo = (ms, duracionMin) =>
  !!duracionMin && ms >= duracionMin * 60_000;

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
