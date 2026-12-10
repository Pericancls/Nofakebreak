// Carga una sola vez lo precargado (dic-4.js, dic-10.js). Ids fijos:
// si el documento ya existe (aunque esté borrado) no se toca, así no
// se duplica en otro dispositivo ni revive lo que David borró.
// Espera a tener los datos del servidor (nube 'ok') antes de decidir.
import { guardar } from '../nucleo/datos.js?v=17';
import { EMULADOR } from '../nucleo/firebase.js?v=17';
import { hoy } from '../util/fechas.js?v=17';
import { alCambiar } from '../plan/estado.js?v=17';
import { faltan } from './faltan.js?v=17';
import * as dic4 from './dic-4.js?v=17';
import * as dic10 from './dic-10.js?v=17';

const SEMILLAS = { 'dic-4': dic4, 'dic-10': dic10 };

let revisado = false;

// En pruebas solo si se pide: ?semilla (todas) o ?semilla=dic-10.
function cuales() {
  if (!EMULADOR) return Object.values(SEMILLAS);
  const p = new URLSearchParams(location.search);
  if (!p.has('semilla')) return [];
  const una = SEMILLAS[p.get('semilla')];
  return una ? [una] : Object.values(SEMILLAS);
}

export function prepararSemillas() {
  const semillas = cuales();
  if (!semillas.length) return;
  alCambiar((datos, nube) => {
    if (revisado || nube !== 'ok') return;
    revisado = true;
    const base = Date.now();
    for (const s of semillas) {
      for (const f of faltan(s.semilla(base), datos, hoy())) {
        guardar(f.col, f.id, f.campos);
      }
    }
  });
}

// Al cambiar de cuenta se vuelve a revisar.
export function olvidarSemillas() {
  revisado = false;
}
