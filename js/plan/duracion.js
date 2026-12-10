// Al soltar en el horario algo sin duración: "¿cuánto dura?".
// preguntarDuracion(nombre) → min, null (sin duración) o undefined
// (cerró sin elegir).
import { $ } from '../util/dom.js?v=16';

let responder = null;

export function prepararDuracion() {
  const dlg = $('duracion');
  $('dur-opciones').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-min]');
    if (b) cerrar(Number(b.dataset.min));
  });
  $('dur-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const min = Math.round(Number($('dur-min').value));
    if (min > 0) cerrar(Math.min(min, 16 * 60));
  });
  $('dur-sin').addEventListener('click', () => cerrar(null));
  dlg.addEventListener('close', () => cerrar(undefined));
}

export function preguntarDuracion(nombre) {
  cerrar(undefined); // por si había otra pregunta abierta
  $('dur-nombre').textContent = nombre;
  $('dur-min').value = '';
  $('duracion').showModal();
  return new Promise((r) => { responder = r; });
}

function cerrar(valor) {
  const r = responder;
  responder = null;
  if ($('duracion').open) $('duracion').close();
  r?.(valor);
}
