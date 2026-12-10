// El horario llega justo al fondo de la pantalla. Lo de arriba cambia
// de alto (🎯 objetivos, botones, días que se acomodan en 1 o 2
// renglones…), así que se mide en vez de adivinarlo en el CSS: si no,
// en la noche "ahora" quedaba debajo de la pantalla.
import { $ } from '../util/dom.js?v=18';

const MINIMO = 320;
const ABAJO = 12; // px libres al fondo

// Dónde empieza la caja con la página hasta arriba. En la compu el
// horario es "sticky": su lugar natural es el de la cuadrícula.
function arribaNatural(caja) {
  const horario = $('horario');
  const dentro = caja.getBoundingClientRect().top
    - horario.getBoundingClientRect().top;
  const pegado = getComputedStyle(horario).position === 'sticky';
  const base = pegado ? $('planear') : horario;
  return base.getBoundingClientRect().top + scrollY + dentro;
}

export function ajustarAlto() {
  const caja = $('horario-caja');
  if (!caja.offsetParent) return;
  const alto = Math.max(MINIMO, innerHeight - arribaNatural(caja) - ABAJO);
  const nuevo = `${Math.floor(alto)}px`;
  if (caja.style.height !== nuevo) caja.style.height = nuevo;
}

export function prepararAlto() {
  addEventListener('resize', ajustarAlto);
  const ro = new ResizeObserver(() => ajustarAlto());
  for (const id of ['objetivos', 'dias', 'horario-rapidos']) ro.observe($(id));
}
