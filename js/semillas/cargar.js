// Carga una sola vez lo precargado (ver dic-4.js). Ids fijos: si el
// documento ya existe (aunque esté borrado) no se toca, así no se
// duplica en otro dispositivo ni revive lo que David borró.
// Espera a tener los datos del servidor (nube 'ok') antes de decidir.
import { guardar } from '../nucleo/datos.js?v=10';
import { EMULADOR } from '../nucleo/firebase.js?v=10';
import { hoy } from '../util/fechas.js?v=10';
import { alCambiar } from '../plan/estado.js?v=10';
import { semilla, faltan } from './dic-4.js?v=10';

let revisado = false;

export function prepararSemillas() {
  // En pruebas solo si se pide con ?semilla.
  if (EMULADOR && !new URLSearchParams(location.search).has('semilla')) return;
  alCambiar((datos, nube) => {
    if (revisado || nube !== 'ok') return;
    revisado = true;
    const lista = faltan(semilla(Date.now()), datos.actividades, hoy());
    for (const s of lista) guardar('actividades', s.id, s.campos);
  });
}

// Al cambiar de cuenta se vuelve a revisar.
export function olvidarSemillas() {
  revisado = false;
}
