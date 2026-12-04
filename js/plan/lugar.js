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

// Backlog agrupado por categoría: { categoria, pos (lugar dentro de
// su grupo), marca, abajo }. Sobre el título de un grupo = primera de
// ese grupo; justo arriba de un título = última del grupo anterior.
export function lugarEnBacklog(lista, y, sin) {
  const hijos = [...lista.querySelectorAll(':scope > .grupo, :scope > .fila')]
    .filter((h) => h.dataset.id !== sin);
  let grupo = null;
  let pos = 0;
  let ultima = null;
  for (const h of hijos) {
    const r = h.getBoundingClientRect();
    if (h.classList.contains('grupo')) {
      if (y < r.bottom) {
        if (y >= r.top || grupo === null) {
          const categoria = h.dataset.categoria;
          return { categoria, pos: 0, marca: h, abajo: true };
        }
        return { categoria: grupo, pos, marca: ultima, abajo: true };
      }
      grupo = h.dataset.categoria;
      pos = 0;
      ultima = h;
    } else if (y < r.top + r.height / 2) {
      return { categoria: grupo, pos, marca: h, abajo: false };
    } else {
      pos++;
      ultima = h;
    }
  }
  return { categoria: grupo, pos, marca: ultima, abajo: true };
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
