// Tira de arriba: Hoy, Mañana, los siguientes días, 📅 y Backlog.
import { $, el } from '../util/dom.js?v=14';
import { sumarDias, etiqueta } from '../util/fechas.js?v=14';

const DIAS_VISIBLES = 7;

// alElegir(valor): valor = 'AAAA-MM-DD' o 'backlog'.
export function prepararDias(alElegir) {
  $('dias').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-valor]');
    if (b) alElegir(b.dataset.valor);
  });
  $('otra-fecha').addEventListener('change', (ev) => {
    if (ev.target.value) alElegir(ev.target.value);
  });
}

// conteo(valor) → cuántas pendientes hay.
export function pintarDias({ sel, hoyT, conteo }) {
  const valores = [];
  for (let i = 0; i < DIAS_VISIBLES; i++) valores.push(sumarDias(hoyT, i));
  const fuera = sel !== 'backlog' && !valores.includes(sel);
  if (fuera) valores.push(sel);
  const botones = valores.map((v) => boton(v, etiqueta(v, hoyT), sel, conteo));
  botones.push(boton('backlog', 'Backlog', sel, conteo));
  $('dias-botones').replaceChildren(...botones);
  $('otra-fecha').value = fuera ? sel : '';
}

function boton(valor, texto, sel, conteo) {
  const n = conteo(valor);
  return el('button', {
    type: 'button',
    className: 'dia' + (valor === sel ? ' elegido' : ''),
    dataset: { valor },
    ariaPressed: String(valor === sel),
  }, el('span', { textContent: texto }),
  el('span', { className: 'cuenta', textContent: n ? String(n) : '' }));
}
