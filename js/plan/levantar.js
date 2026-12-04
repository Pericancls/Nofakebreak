// Con el dedo (iPhone, iPad) o con mouse en pantalla angosta: dejar
// presionada una actividad un momento y moverla. Una copia sigue al
// dedo y se suelta igual que con el mouse (js/plan/soltar.js): en otro
// lugar de la lista, en el backlog, en un día de la tira o en el
// horario. Si se mueve antes de tiempo, es scroll o deslizar.
import { levantar, sobre, soltarEn, cancelarArrastre } from './soltar.js?v=11';

const ESPERA = 400; // ms presionada antes de agarrarla
const ARRANQUE = 8; // px: moverse antes = scroll o deslizar
const BORDE = 48; // px: cerca del borde, la lista o el horario se recorren
const PASO = 10; // px por cuadro al recorrer

const SELECTOR = '#lista .fila, #lista-lado .fila, #lista-atrasadas .fila,'
  + ' #horario-bloques .bloque:not(.arrastrable):not(.traslado)';

let activo = null;
let dia = () => null;

export const levantando = () => !!activo?.listo;

// opciones: { dia() → fecha que se ve }
export function activarLevantar(caja, op) {
  dia = op.dia;
  caja.addEventListener('pointerdown', empezar);
  caja.addEventListener('pointermove', mover);
  caja.addEventListener('pointerup', (ev) => soltar(ev));
  caja.addEventListener('pointercancel', (ev) => soltar(ev, true));
  // iPhone/iPad: que no haga scroll mientras se mueve.
  caja.addEventListener('touchmove', (ev) => {
    if (activo?.listo) ev.preventDefault();
  }, { passive: false });
  caja.addEventListener('contextmenu', (ev) => {
    if (activo) ev.preventDefault();
  });
}

function empezar(ev) {
  if (ev.button !== 0 || ev.target.closest('input, button')) return;
  const cosa = ev.target.closest(SELECTOR);
  // Con mouse en la compu se arrastra con HTML5 (soltar.js).
  if (!cosa || cosa.draggable) return;
  activo = {
    cosa, id: ev.pointerId, x: ev.clientX, y: ev.clientY,
    px: ev.clientX, py: ev.clientY, listo: false,
  };
  activo.espera = setTimeout(agarrar, ESPERA);
}

function agarrar() {
  if (!activo) return;
  const { cosa, id } = activo;
  activo.listo = true;
  try {
    cosa.setPointerCapture(id);
  } catch {
    // el dedo ya se fue
  }
  navigator.vibrate?.(15);
  levantar(cosa, activo.y);
  activo.copia = copiar(cosa);
  activo.cuadro = requestAnimationFrame(recorrer);
}

// Copia que sigue al dedo (fuera de las cajas con scroll: no se corta).
function copiar(cosa) {
  const r = cosa.getBoundingClientRect();
  const copia = cosa.cloneNode(true);
  copia.removeAttribute('id');
  copia.classList.add('fantasma');
  copia.classList.remove('levantada');
  copia.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;`
    + `width:${r.width}px;height:${r.height}px;margin:0;`;
  document.body.append(copia);
  return copia;
}

function mover(ev) {
  if (!activo || ev.pointerId !== activo.id) return;
  if (!activo.listo) {
    const lejos = Math.abs(ev.clientY - activo.y) > ARRANQUE
      || Math.abs(ev.clientX - activo.x) > ARRANQUE;
    if (lejos) terminar();
    return;
  }
  ev.preventDefault();
  activo.movio = true;
  activo.px = ev.clientX;
  activo.py = ev.clientY;
  const dx = activo.px - activo.x;
  const dy = activo.py - activo.y;
  activo.copia.style.transform = `translate(${dx}px, ${dy}px)`;
  sobre(debajo(), activo.py, dia());
}

// Lo que está bajo el dedo (sin contar la copia ni lo agarrado).
function debajo() {
  const { px, py, cosa, copia } = activo;
  return document.elementsFromPoint(px, py)
    .find((e) => e !== copia && !copia.contains(e) && !cosa.contains(e))
    ?? document.body;
}

// Con el dedo cerca del borde, recorre el horario, el backlog o la
// página (para poder soltar a una hora que no se ve).
function recorrer() {
  if (!activo?.listo) return;
  const { py } = activo;
  const caja = debajo().closest('#horario-caja, #lado');
  const r = caja ? caja.getBoundingClientRect()
    : { top: 0, bottom: innerHeight };
  const paso = py < r.top + BORDE ? -PASO : py > r.bottom - BORDE ? PASO : 0;
  if (paso) {
    if (caja) caja.scrollTop += paso;
    else scrollBy(0, paso);
    sobre(debajo(), py, dia());
  }
  activo.cuadro = requestAnimationFrame(recorrer);
}

function terminar() {
  if (!activo) return;
  clearTimeout(activo.espera);
  cancelAnimationFrame(activo.cuadro);
  activo.copia?.remove();
  activo = null;
}

function soltar(ev, cancelado = false) {
  if (!activo || ev.pointerId !== activo.id) return;
  const { listo, movio, py } = activo;
  const t = listo ? debajo() : null;
  terminar();
  if (!listo) return;
  sinClic();
  if (cancelado || !movio) cancelarArrastre();
  else soltarEn(t, py, dia());
}

// El "clic" que puede dejar al soltarla no abre el editor (solo en la
// pantalla: la pregunta de duración sí se puede tocar enseguida).
function sinClic() {
  const parar = (e) => {
    if (!e.target.closest?.('#planear')) return;
    e.stopPropagation();
    e.preventDefault();
    removeEventListener('click', parar, true);
  };
  addEventListener('click', parar, true);
  setTimeout(() => removeEventListener('click', parar, true), 400);
}
