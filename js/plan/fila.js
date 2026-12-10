// Una fila de actividad. Botones y datos van DEBAJO del nombre
// (en iPhone la fila se aprieta).
import { el } from '../util/dom.js?v=18';
import { etiqueta } from '../util/fechas.js?v=18';
import { describir } from './reglas.js?v=18';
import { conCandado } from '../horario/proyeccion.js?v=18';
import { reloj } from '../crono/tiempo.js?v=18';

// derecha: texto del fondo al deslizar a la derecha.
// conPlay: lleva ▶ (cronómetro) si no es ⚡ ni está hecha.
// conEstrella: ☆/★ "para esta semana" (en el backlog).
export function crearFila(item, opciones = {}) {
  const {
    hoyT, conFecha = false, derecha = 'Mañana →', conPlay = false,
    conEstrella = false,
  } = opciones;
  const li = el('li', {
    className: 'fila' + (item.hecha ? ' hecha' : ''),
    dataset: { id: item.id, nombre: item.nombre ?? '' },
  });
  const linea = el('div', { className: 'linea' },
    palomita(item),
    el('span', { className: 'nombre', textContent: item.nombre }));
  if (conEstrella) linea.append(estrella(item));
  const frente = el('div', { className: 'frente' }, linea);
  const meta = textoMeta(item, hoyT, conFecha);
  const play = conPlay && !item.rapida && !item.hecha ? botonPlay(item) : null;
  if (meta || play) {
    const pie = el('div', { className: 'meta' });
    if (play) pie.append(play);
    if (meta) pie.append(el('span', { textContent: meta }));
    frente.append(pie);
  }
  li.append(
    el('div', { className: 'fondo', ariaHidden: 'true' },
      el('span', { className: 'fondo-der', textContent: derecha }),
      el('span', { className: 'fondo-izq', textContent: '← Backlog' })),
    frente);
  return li;
}

// ▶ debajo del nombre (en iPhone la fila se aprieta).
function botonPlay(item) {
  if (item.corre) {
    return el('span', { className: 'play corre', textContent: '● Corriendo' });
  }
  const texto = item.trabajado > 0
    ? `▶ Seguir · ${reloj(item.trabajado)}` : '▶ Empezar';
  return el('button', {
    type: 'button', className: 'play', textContent: texto,
    ariaLabel: `Empezar: ${item.nombre}`,
  });
}

// ★ = hacerla esta semana (sube hasta arriba de su categoría).
function estrella(item) {
  const si = !!item.estrella;
  return el('button', {
    type: 'button', className: 'estrella', textContent: si ? '★' : '☆',
    ariaPressed: String(si), title: 'Para esta semana',
    ariaLabel: `Para esta semana: ${item.nombre}`,
  });
}

// Casilla para marcar hecha sin abrir la actividad.
export function palomita(item) {
  return el('input', {
    type: 'checkbox', className: 'palomita', checked: !!item.hecha,
    ariaLabel: `Hecha: ${item.nombre}`,
  });
}

function textoMeta(item, hoyT, conFecha) {
  const partes = [];
  if (conFecha && item.fecha) partes.push(etiqueta(item.fecha, hoyT));
  if (item.rec) partes.push(`🔁 ${describir(item.regla)}`);
  if (item.traslado) partes.push('🚗');
  else if (conCandado(item)) partes.push('🔒');
  if (item.hora) partes.push(item.hora);
  if (item.duracion) partes.push(`${item.duracion} min`);
  const n = item.pasos?.length;
  if (n) partes.push(`${n} ${n === 1 ? 'paso' : 'pasos'}`);
  if (item.movidas >= 3) partes.push(`movida ${item.movidas}× · ¿pasos?`);
  return partes.join(' · ');
}
