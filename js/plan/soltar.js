// Compu (con mouse): arrastrar una actividad y soltarla en el backlog,
// en el día, en un día de la tira o en el horario (a una hora).
// HTML5 drag & drop; en el iPhone no se usa (allá se desliza).
import { $, el } from '../util/dom.js?v=9';
import { aHora, INICIO, FIN } from '../horario/proyeccion.js?v=9';
import { PX } from '../horario/vista.js?v=9';

const TIPO = 'application/x-nofakebreak';
const PASO = 5; // min

let arrastre = null; // { id, desdeHorario, agarre (min), largo (min) }
let zona = null; // elemento iluminado
let sombra = null; // marca de la hora en el horario
let alTerminar = null;

// Mientras se arrastra no se redibuja (se perdería lo agarrado).
export const soltando = () => !!arrastre;

// opciones: dia() → fecha que se ve; largoDe(id) → min del bloque;
// alSoltar({ id, a, fecha, hora, desdeHorario }) con
// a = 'backlog' | 'dia' | 'horario' (hora 'HH:MM'); terminado() al
// acabar (para redibujar lo que llegó mientras).
export function activarSoltar(caja, { dia, alSoltar, largoDe, terminado }) {
  alTerminar = terminado;
  caja.addEventListener('dragstart', (ev) => {
    const cosa = ev.target.closest?.('[draggable="true"][data-id]');
    if (!cosa) return;
    const desdeHorario = cosa.classList.contains('bloque');
    const agarre = desdeHorario
      ? (ev.clientY - cosa.getBoundingClientRect().top) / PX : 0;
    arrastre = {
      id: cosa.dataset.id, desdeHorario, agarre,
      largo: largoDe(cosa.dataset.id),
    };
    ev.dataTransfer.setData(TIPO, arrastre.id);
    ev.dataTransfer.setData('text/plain', cosa.dataset.nombre || '');
    ev.dataTransfer.effectAllowed = 'move';
    requestAnimationFrame(() => cosa.classList.add('levantada'));
  });
  caja.addEventListener('dragover', (ev) => {
    if (!arrastre) return;
    const d = destino(ev, dia());
    if (!d) return;
    ev.preventDefault();
    ev.dataTransfer.dropEffect = 'move';
    iluminar(d);
  });
  caja.addEventListener('drop', (ev) => {
    if (!arrastre) return;
    const d = destino(ev, dia());
    ev.preventDefault();
    const datos = { id: arrastre.id, desdeHorario: arrastre.desdeHorario };
    if (d) alSoltar({ ...datos, ...d });
    limpiar();
  });
  caja.addEventListener('dragend', limpiar);
}

// Qué hay debajo del mouse.
function destino(ev, fecha) {
  const t = ev.target;
  const chip = t.closest?.('#dias [data-valor]');
  if (chip) {
    const v = chip.dataset.valor;
    return v === 'backlog' ? { a: 'backlog', zona: chip }
      : { a: 'dia', fecha: v, zona: chip };
  }
  if (t.closest?.('#lado')) return { a: 'backlog', zona: $('lado') };
  if (fecha === 'backlog') return null;
  if (t.closest?.('#horario-caja')) {
    const top = $('horario-dia').getBoundingClientRect().top;
    const min = INICIO + (ev.clientY - top) / PX - arrastre.agarre;
    const redondo = Math.round(min / PASO) * PASO;
    const ini = Math.min(Math.max(redondo, INICIO), FIN - PASO);
    return { a: 'horario', fecha, hora: hhmm(ini), ini, zona: null };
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

function quitarSombra() {
  sombra?.remove();
  sombra = null;
}

function limpiar() {
  if (!arrastre) return;
  arrastre = null;
  zona?.classList.remove('soltar-aqui');
  zona = null;
  quitarSombra();
  for (const x of document.querySelectorAll('.levantada')) {
    x.classList.remove('levantada');
  }
  alTerminar?.();
}
