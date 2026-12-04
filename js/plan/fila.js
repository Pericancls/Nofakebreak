// Una fila de actividad. Botones y datos van DEBAJO del nombre
// (en iPhone la fila se aprieta).
import { el } from '../util/dom.js?v=2';
import { etiqueta } from '../util/fechas.js?v=2';
import { describir } from './reglas.js?v=2';

export function crearFila(item, { hoyT, conFecha = false } = {}) {
  const li = el('li', {
    className: 'fila' + (item.hecha ? ' hecha' : ''),
    dataset: { id: item.id, nombre: item.nombre ?? '' },
  });
  const linea = el('div', { className: 'linea' });
  if (item.rapida) {
    linea.append(el('input', {
      type: 'checkbox', className: 'palomita', checked: !!item.hecha,
      ariaLabel: `Hecha: ${item.nombre}`,
    }));
  }
  linea.append(el('span', { className: 'nombre', textContent: item.nombre }));
  const frente = el('div', { className: 'frente' }, linea);
  const meta = textoMeta(item, hoyT, conFecha);
  if (meta) frente.append(el('div', { className: 'meta', textContent: meta }));
  li.append(
    el('div', { className: 'fondo', ariaHidden: 'true' },
      el('span', { className: 'fondo-der', textContent: 'Mañana →' }),
      el('span', { className: 'fondo-izq', textContent: '← Backlog' })),
    frente);
  return li;
}

function textoMeta(item, hoyT, conFecha) {
  const partes = [];
  if (conFecha && item.fecha) partes.push(etiqueta(item.fecha, hoyT));
  if (item.rec) partes.push(`🔁 ${describir(item.regla)}`);
  if (item.hora) partes.push(item.hora);
  if (item.duracion) partes.push(`${item.duracion} min`);
  const n = item.pasos?.length;
  if (n) partes.push(`${n} ${n === 1 ? 'paso' : 'pasos'}`);
  if (item.movidas >= 3) partes.push(`movida ${item.movidas}× · ¿pasos?`);
  return partes.join(' · ');
}
