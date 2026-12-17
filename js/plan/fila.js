// Una fila de actividad. Botones y datos van DEBAJO del nombre
// (en iPhone la fila se aprieta).
import { el } from '../util/dom.js?v=20';
import { etiqueta } from '../util/fechas.js?v=20';
import { describir } from './reglas.js?v=20';
import { resuelta } from './listas.js?v=20';
import { conCandado } from '../horario/proyeccion.js?v=20';
import { reloj } from '../crono/tiempo.js?v=20';
import { esEjercicio } from '../medir/calculo.js?v=20';

// derecha: texto del fondo al deslizar a la derecha.
// conPlay: lleva ▶ (cronómetro) si no es ⚡ ni está hecha.
// conEstrella: ☆/★ "para esta semana" (en el backlog).
// colores: Map categoría → color; si viene, la fila lleva su orilla
// de color y el nombre de la categoría a la derecha (como el horario).
// conDescanso: 💤 a la derecha si es de ejercicio (día de descanso).
export function crearFila(item, opciones = {}) {
  const {
    hoyT, conFecha = false, derecha = 'Mañana →', conPlay = false,
    conEstrella = false, colores = null, conDescanso = false,
  } = opciones;
  const li = el('li', {
    className: 'fila' + (item.hecha ? ' hecha'
      : item.descanso ? ' descanso' : ''),
    dataset: { id: item.id, nombre: item.nombre ?? '' },
  });
  const linea = el('div', { className: 'linea' },
    palomita(item),
    el('span', { className: 'nombre', textContent: item.nombre }));
  if (conEstrella) linea.append(estrella(item));
  const cat = colores ? item.categoria?.trim() : '';
  if (cat) {
    linea.append(el('span', { className: 'f-cat', textContent: cat }));
  }
  if (conDescanso && item.fecha && esEjercicio(item)) {
    linea.append(cajaDescanso(item));
  }
  const frente = el('div', { className: 'frente' }, linea);
  const meta = textoMeta(item, hoyT, conFecha);
  const play = conPlay && !item.rapida && !resuelta(item)
    ? botonPlay(item) : null;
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
  const c = cat && colores.get(cat);
  if (c) {
    li.style.setProperty('--cat', c);
    li.classList.add('con-cat');
  }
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

// 💤 Casilla de día de descanso: no se hizo, pero vale (2 a la semana).
function cajaDescanso(item) {
  const si = !!item.descanso;
  return el('button', {
    type: 'button', className: 'caja-descanso', textContent: '💤',
    role: 'checkbox', ariaChecked: String(si), title: 'Día de descanso',
    ariaLabel: `Día de descanso: ${item.nombre}`,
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
  if (item.descanso) partes.push('💤 Descanso');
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
