// Dónde caería una fila al reordenar la lista (mouse y dedo).

// Entre qué filas cae `y` (sin contar la que se mueve, `sin`):
// { pos, marca (fila junto a la que cae), abajo (cae después de ella) }.
export function lugarEnLista(lista, y, sin) {
  const filas = [...lista.querySelectorAll(':scope > .fila')]
    .filter((f) => f.dataset.id !== sin);
  const pos = filas.findIndex((f) => {
    const r = f.getBoundingClientRect();
    return y < r.top + r.height / 2;
  });
  if (pos === -1) {
    return { pos: filas.length, marca: filas.at(-1), abajo: true };
  }
  return { pos, marca: filas[pos], abajo: false };
}

// Línea donde caería (null = quitarla).
let marcada = null;
export function marcarLugar(fila, abajo = false) {
  if (marcada && marcada !== fila) {
    marcada.classList.remove('va-antes', 'va-despues');
  }
  marcada = fila ?? null;
  if (!fila) return;
  fila.classList.toggle('va-antes', !abajo);
  fila.classList.toggle('va-despues', abajo);
}
