// "Traer de la app vieja": la primera vez que se abre la v2 sale la
// lista de lo que puede seguir vivo (backlog, 🔁 y plan de hoy en
// adelante). David palomea; se pasa solo eso. El registro viejo se
// copia como archivo (v2/{uid}/historial/{fecha}): se ve en el
// Registro, no cuenta en métricas. Al terminar se anota en
// v2/{uid}/importacion/v1 y ya no vuelve a salir.
import { $, el } from '../util/dom.js?v=18';
import { hoy } from '../util/fechas.js?v=18';
import { guardar } from '../nucleo/datos.js?v=18';
import { leerV1, leerDoc } from '../nucleo/v1.js?v=18';
import { toast } from '../ui/toast.js?v=18';
import * as estado from '../plan/estado.js?v=18';
import { historialV1, pendientesV1, yaEsta } from './v1.js?v=18';

let revisado = false;
let lista = [];
let dias = new Map();

export function prepararImportar() {
  estado.alCambiar((_, nube) => {
    if (revisado || nube !== 'ok') return;
    revisado = true;
    revisar().catch(() => {}); // sin permiso o sin red: otro día
  });
  $('imp-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    pasar();
  });
  $('imp-luego').addEventListener('click', () => $('importar').close());
  $('imp-lista').addEventListener('change', contar);
}

// Al cambiar de cuenta.
export function olvidarImportar() {
  revisado = false;
}

async function revisar() {
  if ((await leerDoc('importacion', 'v1'))?.hecho) return;
  const v1 = await leerV1();
  if (!v1) return; // no hay app vieja (o no se pudo leer)
  lista = pendientesV1(v1, hoy());
  dias = historialV1(v1.log);
  if (!lista.length && !dias.size) {
    guardar('importacion', 'v1', { hecho: true, pasadas: 0, archivadas: 0 });
    return;
  }
  pintar(estado.leer());
  $('importar').showModal();
}

function pintar(datos) {
  $('imp-registro').textContent = dias.size
    ? `Tu registro viejo (${dias.size} días) se pasa como archivo: se ve `
      + 'en el Registro, pero no cuenta en las métricas.' : '';
  const hijos = [];
  let grupo = '';
  lista.forEach((p, i) => {
    if (p.grupo !== grupo) {
      grupo = p.grupo;
      hijos.push(el('li', { className: 'imp-grupo', textContent: grupo }));
    }
    const ya = yaEsta(p.nombre, datos);
    hijos.push(el('li', {}, el('label', {},
      el('input', { type: 'checkbox', dataset: { i: String(i) } }),
      el('span', { className: 'imp-nombre', textContent: p.nombre }),
      ya ? el('span', { className: 'imp-ya', textContent: 'ya está' }) : '',
      el('span', { className: 'imp-detalle', textContent: p.detalle }))));
  });
  $('imp-lista').replaceChildren(...hijos);
  contar();
}

const elegidos = () => [...$('imp-lista').querySelectorAll('input:checked')]
  .map((c) => lista[Number(c.dataset.i)]);

function contar() {
  $('imp-pasar').textContent = `Pasar (${elegidos().length})`;
}

function pasar() {
  const si = elegidos();
  for (const [fecha, bloques] of dias) {
    guardar('historial', fecha, { bloques, origen: 'v1' });
  }
  for (const p of si) guardar(p.col, p.id, p.campos);
  guardar('importacion', 'v1', {
    hecho: true, pasadas: si.length, archivadas: lista.length - si.length,
    dias: dias.size,
  });
  $('importar').close();
  toast(`Listo: ${si.length} pasadas, ${lista.length - si.length} archivadas.`);
}
