// Dejar picado un botón: si se aguanta ESPERA ms hace otra cosa y el
// toque normal no cuenta. Mientras, el botón se va llenando (css
// `.picado`). Si se suelta antes, es un toque normal.
export const ESPERA = 1000;

export function alDejarPicado(boton, hacer) {
  let espera = 0;
  const soltar = () => {
    clearTimeout(espera);
    boton.classList.remove('picado');
  };
  boton.classList.add('se-pica');
  boton.style.setProperty('--espera', `${ESPERA}ms`);
  boton.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0) return;
    soltar();
    boton.classList.add('picado');
    espera = setTimeout(() => {
      soltar();
      sinClic();
      navigator.vibrate?.(15);
      hacer();
    }, ESPERA);
  });
  for (const e of ['pointerup', 'pointercancel', 'pointerleave']) {
    boton.addEventListener(e, soltar);
  }
  // Android y Windows táctil: sin menú al dejarlo picado.
  boton.addEventListener('contextmenu', (ev) => ev.preventDefault());
}

// El clic que sale al levantar el dedo no agrega ni toca lo que se abrió.
function sinClic() {
  const parar = (ev) => {
    ev.stopPropagation();
    ev.preventDefault();
  };
  const alSoltar = () => {
    removeEventListener('pointerup', alSoltar, true);
    removeEventListener('pointercancel', alSoltar, true);
    setTimeout(() => removeEventListener('click', parar, true), 400);
  };
  addEventListener('click', parar, true);
  addEventListener('pointerup', alSoltar, true);
  addEventListener('pointercancel', alSoltar, true);
}
