// Pestañas de arriba: Planear · Registro · Semana. Siempre abre en
// Planear (lo del día primero).
import { $ } from '../util/dom.js?v=11';

const alAbrir = new Map(); // pantalla → fn

// abrir: { registro: fn, semana: fn } (se llaman al entrar).
export function prepararPantallas(abrir = {}) {
  for (const [k, fn] of Object.entries(abrir)) alAbrir.set(k, fn);
  $('pantallas').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-pantalla]');
    if (b) ir(b.dataset.pantalla);
  });
}

export function ir(pantalla) {
  for (const b of $('pantallas').querySelectorAll('[data-pantalla]')) {
    const si = b.dataset.pantalla === pantalla;
    b.ariaPressed = String(si);
    $(b.dataset.pantalla).hidden = !si;
  }
  $('rapidos').hidden = pantalla !== 'planear';
  alAbrir.get(pantalla)?.();
  window.scrollTo(0, 0);
}
