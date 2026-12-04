// Botones rápidos (bañarme, comida, ejercicio, descanso): un toque
// crea la actividad de hoy y arranca el cronómetro. Se editan con ✎
// (agregar, cambiar, borrar). Se guardan en v2/{uid}/rapidos/{id}.
import { $, el } from '../util/dom.js?v=12';
import { guardar, borrar, nuevoId } from '../nucleo/datos.js?v=12';

const COL = 'rapidos';

// Ids fijos: dos dispositivos que los ponen a la vez no los duplican.
const DE_INICIO = [
  { id: 'rapido-banarme', nombre: 'Bañarme', duracion: 30 },
  { id: 'rapido-comida', nombre: 'Comida', duracion: 45 },
  { id: 'rapido-ejercicio', nombre: 'Ejercicio', duracion: 60 },
  { id: 'rapido-descanso', nombre: 'Descanso', duracion: 15 },
];

export const vivos = (rapidos) => rapidos.filter((r) => !r.borrado)
  .sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));

// Solo la primera vez (si no hay ninguno, ni borrados).
export function ponerDeInicio(rapidos) {
  if (rapidos.length) return;
  DE_INICIO.forEach(({ id, ...r }, orden) => guardar(COL, id, { ...r, orden }));
}

let actuales = [];

export function prepararEditorRapidos() {
  $('rap-form').addEventListener('submit', guardarTodos);
  $('rap-cancelar').addEventListener('click', () => $('rapidos-editor').close());
  $('rap-agregar').addEventListener('click', () => {
    const li = fila({ nombre: '', duracion: 15 });
    $('rap-lista').append(li);
    li.querySelector('input').focus();
  });
  $('rap-lista').addEventListener('click', (ev) => {
    if (ev.target.matches('.quitar')) ev.target.closest('li').remove();
  });
}

export function abrirEditorRapidos(rapidos) {
  actuales = vivos(rapidos);
  $('rap-lista').replaceChildren(...actuales.map(fila));
  $('rapidos-editor').showModal();
}

function fila(r) {
  return el('li', { dataset: { id: r.id ?? '' } },
    el('input', {
      className: 'rap-nombre', value: r.nombre, placeholder: 'Nombre',
      ariaLabel: 'Nombre del botón', required: true,
    }),
    el('input', {
      className: 'rap-dur', type: 'number', min: 1, step: 1,
      inputMode: 'numeric', value: r.duracion ?? '', ariaLabel: 'Minutos',
    }),
    el('span', { className: 'tenue', textContent: 'min' }),
    el('button', {
      type: 'button', className: 'quitar', textContent: '✕',
      ariaLabel: 'Quitar botón',
    }));
}

function guardarTodos(ev) {
  ev.preventDefault();
  const quedan = new Set();
  [...$('rap-lista').children].forEach((li, orden) => {
    const nombre = li.querySelector('.rap-nombre').value.trim();
    if (!nombre) return;
    const dur = parseInt(li.querySelector('.rap-dur').value, 10);
    const campos = { nombre, duracion: dur > 0 ? dur : null, orden };
    const id = li.dataset.id || nuevoId();
    quedan.add(id);
    const antes = actuales.find((r) => r.id === id);
    const igual = antes && antes.nombre === campos.nombre
      && (antes.duracion ?? null) === campos.duracion && antes.orden === orden;
    if (!igual) guardar(COL, id, campos);
  });
  actuales.filter((r) => !quedan.has(r.id)).forEach((r) => borrar(COL, r.id));
  $('rapidos-editor').close();
}
