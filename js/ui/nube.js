// Indicador de sincronización en la barra de arriba.
import { $ } from '../util/dom.js?v=11';

const TEXTOS = {
  cargando: '…',
  fuera: 'Sin sesión',
  pendiente: 'Guardando…',
  local: 'Guardado aquí',
  ok: 'Sincronizado',
  error: 'Error',
};

let estado = 'cargando';

export function ponerNube(nuevo) {
  estado = nuevo;
  pintar();
}

function pintar() {
  const n = $('nube');
  const sinRed = !navigator.onLine && ['pendiente', 'local'].includes(estado);
  n.dataset.estado = estado;
  n.textContent = sinRed ? 'Sin internet · guardado aquí' : TEXTOS[estado];
}

addEventListener('online', pintar);
addEventListener('offline', pintar);
