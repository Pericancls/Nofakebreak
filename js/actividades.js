// Pantalla mínima para probar la sincronización: crear, editar, borrar.
import { $, el } from './dom.js?v=1';
import { guardar, borrar, escuchar, nuevoId } from './datos.js?v=1';
import { ponerNube } from './nube.js?v=1';

const COL = 'actividades';
const filas = new Map(); // id -> <li>

// Una sola vez al arrancar.
export function prepararActividades() {
  $('form-nueva').addEventListener('submit', agregar);
  $('lista').addEventListener('change', editar);
  $('lista').addEventListener('keydown', enterCierra);
  $('lista').addEventListener('click', alClic);
}

// Al entrar; regresa la función para dejar de escuchar.
export function mostrarActividades() {
  return escuchar(COL, (lista, estado) => {
    pintar(lista);
    ponerNube(estado);
  });
}

export function limpiarActividades() {
  filas.clear();
  $('lista').replaceChildren();
}

function agregar(ev) {
  ev.preventDefault();
  const txt = $('txt-nueva');
  const nombre = txt.value.trim();
  if (!nombre) return;
  guardar(COL, nuevoId(), { nombre, creado: Date.now() });
  txt.value = '';
}

function editar(ev) {
  const input = ev.target.closest('.nombre');
  if (!input) return;
  const nombre = input.value.trim();
  const li = input.closest('li');
  if (!nombre) {
    input.value = li.dataset.nombre;
    return;
  }
  if (nombre !== li.dataset.nombre) guardar(COL, li.dataset.id, { nombre });
}

function enterCierra(ev) {
  if (ev.key === 'Enter' && ev.target.matches('.nombre')) ev.target.blur();
}

function alClic(ev) {
  const btn = ev.target.closest('.borrar');
  if (btn) borrar(COL, btn.closest('li').dataset.id);
}

// Actualiza solo lo que cambió; no toca el campo que se está editando.
function pintar(lista) {
  lista.sort((a, b) => (a.creado ?? 0) - (b.creado ?? 0));
  const ul = $('lista');
  const vivos = new Set(lista.map((a) => a.id));
  for (const [id, li] of filas) {
    if (!vivos.has(id)) {
      li.remove();
      filas.delete(id);
    }
  }
  lista.forEach((a, i) => {
    const li = filas.get(a.id) || crearFila(a.id);
    actualizarFila(li, a.nombre ?? '');
    if (ul.children[i] !== li) ul.insertBefore(li, ul.children[i] || null);
  });
  $('vacio').hidden = lista.length > 0;
}

function crearFila(id) {
  const li = el('li', { dataset: { id } },
    el('input', { className: 'nombre', ariaLabel: 'Nombre' }),
    el('div', { className: 'acciones' },
      el('button', {
        className: 'enlace borrar', type: 'button', textContent: 'Borrar',
      })));
  filas.set(id, li);
  return li;
}

function actualizarFila(li, nombre) {
  li.dataset.nombre = nombre;
  const input = li.querySelector('.nombre');
  if (document.activeElement !== input && input.value !== nombre) {
    input.value = nombre;
  }
}
