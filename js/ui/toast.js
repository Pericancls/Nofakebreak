// Aviso abajo de la pantalla, opcionalmente con un botón (Deshacer).
// Oculto lleva pointer-events:none (si no, bloquea clics en Windows).
import { $, el } from '../util/dom.js?v=17';

let tiempo = 0;
let accionActual = null;

export function toast(texto, { ms = 3000, accion, alAccion } = {}) {
  const t = $('toast');
  t.replaceChildren(el('span', { textContent: texto }));
  accionActual = alAccion || null;
  if (accion && alAccion) {
    t.append(el('button', {
      type: 'button', className: 'toast-accion', textContent: accion,
    }));
  }
  t.classList.add('visible');
  clearTimeout(tiempo);
  tiempo = setTimeout(ocultar, accion ? Math.max(ms, 5000) : ms);
}

function ocultar() {
  $('toast').classList.remove('visible');
  accionActual = null;
}

export function prepararToast() {
  $('toast').addEventListener('click', (ev) => {
    if (!ev.target.matches('.toast-accion') || !accionActual) return;
    const fn = accionActual;
    ocultar();
    fn();
  });
}
