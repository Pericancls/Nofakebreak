// Arrastrar una actividad y soltarla en el backlog, en el día (en un
// lugar de la lista), en un día de la tira o en el horario (a una
// hora). Con mouse en la compu: HTML5 drag & drop (aquí). Con el dedo:
// js/plan/levantar.js usa levantar / sobre / soltarEn.
import { $, el } from '../util/dom.js?v=11';
import { aHora, INICIO, FIN } from '../horario/proyeccion.js?v=11';
import { PX } from '../horario/vista.js?v=11';
import { lugarEnLista, lugarEnBacklog, marcarLugar } from './lugar.js?v=11';

const TIPO = 'application/x-nofakebreak';
const PASO = 5; // min

let arrastre = null; // { id, desdeHorario, agarre (min), largo (min) }
let zona = null; // elemento iluminado
let sombra = null; // marca de la hora en el horario
let alTerminar = null;
let alSoltarCosa = null;
let largoDe = () => 0;

// Mientras se arrastra no se redibuja (se perdería lo agarrado).
export const soltando = () => !!arrastre;

// opciones: dia() → fecha que se ve; largoDe(id) → min del bloque;
// alSoltar({ id, a, fecha, hora, pos, categoria, desdeHorario }) con
// a = 'backlog' | 'dia' | 'horario' (hora 'HH:MM'; pos = lugar en la
// lista del día o en su grupo del backlog; categoria = grupo del
// backlog donde cayó); terminado() al acabar (para redibujar lo que
// llegó mientras).
export function activarSoltar(caja, op) {
  alTerminar = op.terminado;
  alSoltarCosa = op.alSoltar;
  largoDe = op.largoDe;
  const { dia } = op;
  caja.addEventListener('dragstart', (ev) => {
    const cosa = ev.target.closest?.('[draggable="true"][data-id]');
    if (!cosa) return;
    levantar(cosa, ev.clientY);
    ev.dataTransfer.setData(TIPO, arrastre.id);
    ev.dataTransfer.setData('text/plain', cosa.dataset.nombre || '');
    ev.dataTransfer.effectAllowed = 'move';
  });
  caja.addEventListener('dragover', (ev) => {
    if (!arrastre) return;
    if (!sobre(ev.target, ev.clientY, dia())) return;
    ev.preventDefault();
    ev.dataTransfer.dropEffect = 'move';
  });
  caja.addEventListener('drop', (ev) => {
    if (!arrastre) return;
    ev.preventDefault();
    soltarEn(ev.target, ev.clientY, dia());
  });
  caja.addEventListener('dragend', cancelarArrastre);
}

// Agarra `cosa` (fila o bloque del horario); y = donde está el puntero.
export function levantar(cosa, y) {
  const desdeHorario = cosa.classList.contains('bloque');
  const agarre = desdeHorario
    ? (y - cosa.getBoundingClientRect().top) / PX : 0;
  arrastre = {
    id: cosa.dataset.id, desdeHorario, agarre,
    largo: largoDe(cosa.dataset.id),
  };
  requestAnimationFrame(() => cosa.classList.add('levantada'));
}

// Pasa por encima de `t` (elemento bajo el puntero): marca dónde caería.
// Regresa el destino o null si ahí no se puede soltar.
export function sobre(t, y, fecha) {
  if (!arrastre) return null;
  const d = destino(t, y, fecha);
  if (d) iluminar(d);
  else apagar();
  return d;
}

// Suelta sobre `t`; avisa a la pantalla (alSoltar) y limpia.
export function soltarEn(t, y, fecha) {
  if (!arrastre) return;
  const d = destino(t, y, fecha);
  const datos = { id: arrastre.id, desdeHorario: arrastre.desdeHorario };
  const { a, hora, pos, categoria } = d ?? {};
  if (d) alSoltarCosa({ ...datos, a, fecha: d.fecha, hora, pos, categoria });
  cancelarArrastre();
}

// Qué hay en `t` (debajo del puntero).
function destino(t, y, fecha) {
  const chip = t.closest?.('#dias [data-valor]');
  if (chip) {
    const v = chip.dataset.valor;
    return v === 'backlog' ? { a: 'backlog', zona: chip }
      : { a: 'dia', fecha: v, zona: chip };
  }
  // Al backlog: en la categoría y el lugar donde cae.
  if (t.closest?.('#lado')) {
    const lugar = lugarEnBacklog($('lista-lado'), y, arrastre.id);
    return { a: 'backlog', zona: $('lado'), ...lugar };
  }
  if (fecha === 'backlog') {
    if (!t.closest?.('#lista')) return null;
    const lugar = lugarEnBacklog($('lista'), y, arrastre.id);
    return { a: 'backlog', zona: $('lista'), ...lugar };
  }
  if (t.closest?.('#horario-caja')) {
    const top = $('horario-dia').getBoundingClientRect().top;
    const min = INICIO + (y - top) / PX - arrastre.agarre;
    const redondo = Math.round(min / PASO) * PASO;
    const ini = Math.min(Math.max(redondo, INICIO), FIN - PASO);
    return { a: 'horario', fecha, hora: hhmm(ini), ini, zona: null };
  }
  if (t.closest?.('#lista')) {
    const lugar = lugarEnLista($('lista'), y, arrastre.id);
    return { a: 'dia', fecha, zona: $('lista'), ...lugar };
  }
  if (t.closest?.('#planear')) return { a: 'dia', fecha, zona: $('lista') };
  return null;
}

// 'HH:MM' como el <input type=time> del editor.
const hhmm = (min) => aHora(min).padStart(5, '0');

function iluminar(d) {
  if (zona !== d.zona) {
    zona?.classList.remove('soltar-aqui');
    zona = d.zona;
    zona?.classList.add('soltar-aqui');
  }
  if (d.a === 'horario') ponerSombra(d.ini);
  else quitarSombra();
  marcarLugar(d.marca, d.abajo);
}

function ponerSombra(ini) {
  if (!sombra) {
    sombra = el('div', { className: 'sombra-hora' });
    $('horario-dia').append(sombra);
  }
  const largo = Math.min(arrastre.largo, FIN - ini);
  sombra.style.top = `${(ini - INICIO) * PX}px`;
  sombra.style.height = `${largo * PX}px`;
  sombra.textContent = `${aHora(ini)}–${aHora(ini + largo)}`;
}

function apagar() {
  zona?.classList.remove('soltar-aqui');
  zona = null;
  quitarSombra();
  marcarLugar(null);
}

function quitarSombra() {
  sombra?.remove();
  sombra = null;
}

export function cancelarArrastre() {
  if (!arrastre) return;
  arrastre = null;
  apagar();
  for (const x of document.querySelectorAll('.levantada')) {
    x.classList.remove('levantada');
  }
  alTerminar?.();
}
