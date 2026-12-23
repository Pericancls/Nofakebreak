// Casillas de categoría (chips): una a la vez, tocarla otra vez la
// quita. Se usan bajo "Agregar" y en el editor.
import { el } from '../util/dom.js?v=32';

// nombres: las categorías; colores: nombre → color; elegida: nombre.
export function pintarChips(caja, nombres, colores, elegida = null) {
  caja.replaceChildren(...nombres.map((n) => {
    const b = el('button', {
      type: 'button', className: 'chip-cat',
      ariaPressed: String(n === elegida), dataset: { cat: n },
    }, el('span', { className: 'cat-punto', ariaHidden: 'true' }), n);
    const c = colores.get(n);
    if (c) b.style.setProperty('--cat', c);
    return b;
  }));
}

// La que está prendida (o null).
export function elegidaEn(caja) {
  return caja.querySelector('.chip-cat[aria-pressed="true"]')
    ?.dataset.cat ?? null;
}

export function apagarChips(caja) {
  for (const b of caja.querySelectorAll('.chip-cat')) b.ariaPressed = 'false';
}

// Falta elegir: las casillas parpadean.
export function parpadear(caja) {
  caja.classList.remove('falta');
  void caja.offsetWidth; // reinicia la animación
  caja.classList.add('falta');
}

// Al tocar una: se prende (y se apagan las demás) o se apaga.
export function activarChips(caja, alCambiar = () => {}) {
  caja.addEventListener('click', (ev) => {
    const b = ev.target.closest('.chip-cat');
    if (!b) return;
    const prender = b.ariaPressed !== 'true';
    apagarChips(caja);
    b.ariaPressed = String(prender);
    alCambiar(prender ? b.dataset.cat : null);
  });
}
