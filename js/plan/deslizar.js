// Deslizar filas con el dedo (o el mouse):
// derecha → alDeslizar('derecha', li); izquierda → 'izquierda'.
import { levantando } from './levantar.js?v=18';

const UMBRAL = 80; // px para que cuente
const ARRANQUE = 10; // px antes de decidir si es deslizar o scroll

let activo = null;
let ultimoDeslizar = 0;

export const deslizando = () => !!activo?.movio;

// Para no abrir el editor con el "clic" que deja un deslizar.
export const recienDeslizado = () => Date.now() - ultimoDeslizar < 400;

// opciones: { alDeslizar(dir, li), alSoltar(), puede(dir, li) }
export function activarDeslizar(lista, opciones) {
  lista.addEventListener('pointerdown', (ev) => empezar(ev));
  lista.addEventListener('pointermove', (ev) => mover(ev, opciones));
  lista.addEventListener('pointerup', (ev) => soltar(ev, opciones));
  lista.addEventListener('pointercancel', (ev) => soltar(ev, opciones, true));
}

function empezar(ev) {
  if (ev.button !== 0 || ev.target.closest('input, button')) return;
  const frente = ev.target.closest('.frente');
  if (!frente) return;
  // Compu con mouse: esa fila se arrastra (js/plan/soltar.js).
  if (ev.pointerType === 'mouse' && frente.closest('.fila').draggable) return;
  activo = {
    frente, li: frente.closest('.fila'), id: ev.pointerId,
    x: ev.clientX, y: ev.clientY, dx: 0, movio: false,
  };
}

function mover(ev, { puede }) {
  if (!activo || ev.pointerId !== activo.id) return;
  if (levantando()) {
    activo = null; // la está moviendo con el dedo
    return;
  }
  let dx = ev.clientX - activo.x;
  const dy = ev.clientY - activo.y;
  if (!activo.movio) {
    if (Math.abs(dy) > ARRANQUE && Math.abs(dy) > Math.abs(dx)) {
      activo = null; // es scroll
      return;
    }
    if (Math.abs(dx) < ARRANQUE) return;
    activo.movio = true;
    try {
      activo.frente.setPointerCapture(ev.pointerId);
    } catch {
      // la fila se redibujó (llegó un cambio del servidor) o el puntero
      // ya se fue: se sigue deslizando sin capturarlo
    }
    activo.li.classList.add('moviendo');
  }
  const dir = dx > 0 ? 'derecha' : 'izquierda';
  if (puede && !puede(dir, activo.li)) dx /= 5; // se resiste
  activo.dx = dx;
  activo.frente.style.transform = `translateX(${dx}px)`;
  activo.li.dataset.dir = dir;
}

function soltar(ev, { alDeslizar, alSoltar, puede }, cancelado = false) {
  if (!activo || ev.pointerId !== activo.id) return;
  const { li, frente, dx, movio } = activo;
  activo = null;
  if (!movio) return;
  ultimoDeslizar = Date.now();
  frente.style.transform = '';
  li.classList.remove('moviendo');
  delete li.dataset.dir;
  const dir = dx > 0 ? 'derecha' : 'izquierda';
  const lejos = Math.abs(dx) >= UMBRAL;
  if (!cancelado && lejos && (!puede || puede(dir, li))) alDeslizar(dir, li);
  alSoltar?.();
}
