// Arrastrar bloques arriba/abajo en una línea de tiempo (horario y
// registro). Con el mouse arranca al moverlo; con el dedo hay que
// dejarlo presionado un momento (si no, es scroll). Se acomoda de
// 5 en 5 min.
const ESPERA = 350; // ms presionado (dedo) antes de agarrarlo
const ARRANQUE = 6; // px: antes de agarrarlo, moverse más = scroll

let activo = null;
let ultimo = 0;

export const arrastrando = () => !!activo?.listo;

// Para no abrir el editor con el "clic" que deja un arrastre.
export const recienArrastrado = () => Date.now() - ultimo < 400;

// opciones: { selector, px (por minuto), paso (min), puede(b),
//   alMover(b, deltaMin), alSoltar(b, deltaMin) → false = regresa,
//   alFinal() }
export function activarArrastrar(caja, op) {
  caja.addEventListener('pointerdown', (ev) => empezar(ev, op));
  caja.addEventListener('pointermove', (ev) => mover(ev, op));
  caja.addEventListener('pointerup', (ev) => soltar(ev, op));
  caja.addEventListener('pointercancel', (ev) => soltar(ev, op, true));
  // iPhone: que no haga scroll mientras se arrastra.
  caja.addEventListener('touchmove', (ev) => {
    if (activo?.listo) ev.preventDefault();
  }, { passive: false });
  caja.addEventListener('contextmenu', (ev) => {
    if (activo) ev.preventDefault();
  });
}

function empezar(ev, op) {
  const b = ev.target.closest(op.selector);
  if (!b || ev.button !== 0 || ev.target.closest('input')) return;
  if (op.puede && !op.puede(b)) return;
  const mouse = ev.pointerType === 'mouse';
  activo = {
    b, id: ev.pointerId, x: ev.clientX, y: ev.clientY, delta: 0,
    top: parseFloat(b.style.top) || 0, listo: false, mouse, movio: false,
  };
  if (!mouse) {
    activo.espera = setTimeout(() => agarrar(ev.pointerId), ESPERA);
  }
}

function agarrar(id) {
  if (!activo || activo.id !== id) return;
  activo.listo = true;
  activo.b.classList.add('agarrado');
  try {
    activo.b.setPointerCapture(id);
  } catch {
    // el puntero ya se fue
  }
  navigator.vibrate?.(15);
}

function mover(ev, op) {
  if (!activo || ev.pointerId !== activo.id) return;
  const dy = ev.clientY - activo.y;
  const lejos = Math.abs(dy) > ARRANQUE || Math.abs(ev.clientX - activo.x) > ARRANQUE;
  if (!activo.listo) {
    if (activo.mouse && Math.abs(dy) > ARRANQUE) agarrar(ev.pointerId);
    else if (lejos) {
      cancelar(); // es scroll
      return;
    } else return;
  }
  ev.preventDefault();
  activo.movio = true;
  const delta = Math.round(dy / op.px / op.paso) * op.paso;
  if (delta === activo.delta) return;
  activo.delta = delta;
  activo.b.style.top = `${activo.top + delta * op.px}px`;
  op.alMover?.(activo.b, delta);
}

function cancelar() {
  if (!activo) return;
  clearTimeout(activo.espera);
  activo.b.classList.remove('agarrado');
  activo = null;
}

function soltar(ev, op, cancelado = false) {
  if (!activo || ev.pointerId !== activo.id) return;
  const { b, delta, top, listo, movio } = activo;
  cancelar();
  if (!listo) return;
  ultimo = Date.now();
  if (!movio || !delta || cancelado || op.alSoltar(b, delta) === false) {
    b.style.top = `${top}px`;
    op.alMover?.(b, 0);
  }
  op.alFinal?.();
}
