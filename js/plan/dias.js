// Tira de arriba: la semana fija de lunes a domingo (L 14 dic), 📅
// para otra fecha, ‹ › para cambiar de semana y Backlog en su renglón.
import { $, el } from '../util/dom.js?v=29';
import {
  aFecha, sumarDias, titulo, MESES,
} from '../util/fechas.js?v=29';

const LETRAS = ['D', 'L', 'M', 'M', 'J', 'V', 'S']; // 0 = domingo

// Lunes de la semana de `t` ('AAAA-MM-DD').
export function lunesDe(t) {
  return sumarDias(t, -((aFecha(t).getDay() + 6) % 7));
}

let visto = null; // lunes de la semana que se ve
let ultimoSel = null;
let ultimo = null; // lo último que se pintó (para las flechas)

// alElegir(valor): valor = 'AAAA-MM-DD' o 'backlog'.
export function prepararDias(alElegir) {
  $('dias').addEventListener('click', (ev) => {
    const f = ev.target.closest('[data-semana]');
    if (f) {
      visto = sumarDias(visto, 7 * Number(f.dataset.semana));
      if (ultimo) pintarDias(ultimo);
      return;
    }
    const b = ev.target.closest('[data-valor]');
    if (b) alElegir(b.dataset.valor);
  });
  $('otra-fecha').addEventListener('change', (ev) => {
    if (!ev.target.value) return;
    visto = lunesDe(ev.target.value);
    alElegir(ev.target.value);
  });
}

// conteo(valor) → cuántas pendientes hay.
export function pintarDias(op) {
  ultimo = op;
  const { sel, hoyT, conteo } = op;
  const esFecha = sel !== 'backlog';
  // Si el día elegido cambió y no está en la semana que se ve, se va
  // a su semana (las flechas solo mueven lo que se ve).
  if (!visto || (esFecha && sel !== ultimoSel
    && (sel < visto || sel > sumarDias(visto, 6)))) {
    visto = lunesDe(esFecha ? sel : hoyT);
  }
  ultimoSel = sel;
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(visto, i));
  $('dias-botones').replaceChildren(
    ...dias.map((v) => botonDia(v, sel, hoyT, conteo(v))));
  const b = $('dias-backlog');
  b.className = 'dia backlog' + (sel === 'backlog' ? ' elegido' : '');
  b.ariaPressed = String(sel === 'backlog');
  const n = conteo('backlog');
  b.querySelector('.cuenta').textContent = n ? String(n) : '';
  // ‹ solo si se ve una semana que no es la de hoy.
  const atras = visto !== lunesDe(hoyT);
  $('semana-atras').hidden = !atras;
  $('dias').classList.toggle('con-atras', atras);
  $('otra-fecha').value = esFecha && !dias.includes(sel) ? sel : '';
}

function botonDia(v, sel, hoyT, n) {
  const d = aFecha(v);
  const clases = ['dia'];
  if (v === sel) clases.push('elegido');
  if (v === hoyT) clases.push('hoy');
  if (v < hoyT) clases.push('pasado');
  return el('button', {
    type: 'button', className: clases.join(' '), dataset: { valor: v },
    ariaPressed: String(v === sel), title: titulo(v),
  },
  el('span', { className: 'd-letra', textContent: LETRAS[d.getDay()] }),
  el('span', { className: 'd-num', textContent: String(d.getDate()) }),
  el('span', { className: 'd-mes', textContent: MESES[d.getMonth()] }),
  el('span', { className: 'cuenta', textContent: n ? String(n) : '' }));
}
