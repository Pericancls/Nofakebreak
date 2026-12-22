// Franja fija arriba: 🎯 los 3 objetivos de la semana y 🏃 cuántos
// días de ejercicio van (puntos llenos = días hechos). Al tocarla se
// editan (el domingo, los de la semana que viene).
import { $, el } from '../util/dom.js?v=30';
import { hoy, titulo } from '../util/fechas.js?v=30';
import { guardar } from '../nucleo/datos.js?v=30';
import { alCambiar, leer } from '../plan/estado.js?v=30';
import { toast } from '../ui/toast.js?v=30';
import {
  CUANTOS, META, DESCANSOS, franja, deLaSemana, semanaAEditar,
} from './semana.js?v=30';

let editando = null; // lunes de la semana que se edita

export function prepararObjetivos() {
  const abrirSi = (ev) => {
    if (ev.type === 'keydown' && ev.key !== 'Enter' && ev.key !== ' ') return;
    ev.preventDefault();
    abrirEditor();
  };
  $('objetivos').addEventListener('click', abrirSi);
  $('objetivos').addEventListener('keydown', abrirSi);
  $('obj-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    guardarEditor();
  });
  $('obj-cancelar').addEventListener('click', () => $('obj-editor').close());
  alCambiar((datos) => pintar(datos));
  // Su alto (--franja) lo usa el horario para caber en la pantalla.
  new ResizeObserver(([e]) => {
    const r = e.target.getBoundingClientRect();
    const alto = Math.ceil(r.height) + 8; // + su margen de abajo
    document.documentElement.style.setProperty('--franja', `${alto}px`);
  }).observe($('objetivos'));
  // Al regresar a la app (puede ser otro día u otra semana).
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) pintar(leer());
  });
}

let ultimo = '';

function pintar(datos) {
  const f = franja(hoy(), datos);
  const clave = JSON.stringify(f);
  if (clave === ultimo) return; // no redibujar si nada cambió
  ultimo = clave;
  const vacia = f.lista.every((t) => !t);
  $('obj-vacio').hidden = !vacia;
  $('obj-lista').hidden = vacia;
  $('obj-lista').replaceChildren(...f.lista.map((t) =>
    el('li', { className: t ? '' : 'tenue', textContent: t || '—' })));
  const puntos = Math.max(f.meta, f.hechos);
  $('obj-puntos').replaceChildren(...Array.from({ length: puntos },
    (_, i) => el('span', { className: i < f.hechos ? 'si' : '' })));
  // 💤 Los días de descanso (azules) en su propia cajita.
  $('obj-descansos').replaceChildren(...Array.from({ length: DESCANSOS },
    (_, i) => el('span', { className: 'des' + (i < f.descansos ? ' si' : '') })));
  $('obj-cuenta').textContent = `${f.hechos}/${f.meta}`;
  $('objetivos').dataset.hechos = String(f.hechos);
  $('objetivos').dataset.descansos = String(f.descansos);
  $('objetivos').title = `Ejercicio: ${f.hechos} de ${f.meta} días esta `
    + `semana · 💤 ${f.descansos} de ${DESCANSOS} descansos`
    + ' · toca para editar los objetivos';
}

function abrirEditor() {
  const t = hoy();
  editando = semanaAEditar(t);
  const o = deLaSemana(leer().objetivos, editando);
  $('obj-titulo').textContent = `Objetivos · semana del ${titulo(editando)}`;
  for (let i = 0; i < CUANTOS; i++) {
    $(`obj-${i + 1}`).value = o?.lista?.[i] ?? '';
  }
  $('obj-meta').value = String(o?.meta || META);
  $('obj-editor').showModal();
}

function guardarEditor() {
  if (!editando) return;
  const lista = Array.from({ length: CUANTOS },
    (_, i) => $(`obj-${i + 1}`).value.trim());
  const meta = Math.min(7, Math.max(1, Number($('obj-meta').value) || META));
  guardar('objetivos', editando, { lista, meta });
  $('obj-editor').close();
  if (editando !== franja(hoy(), leer()).lunes) {
    toast('Guardados para la semana que viene');
  }
}
