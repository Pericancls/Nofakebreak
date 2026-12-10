// Cronómetro: lo que corre (arriba), botones rápidos y los pasos
// antes de ▶. El reloj se actualiza cada segundo SOLO en su texto
// (lección de la v1: no redibujar lo que tiene clics).
// Si la app se cierra con algo corriendo, al abrir sigue solo: el
// bloque abierto está en Firestore (también en otro dispositivo).
import { $, el } from '../util/dom.js?v=15';
import { toast } from '../ui/toast.js?v=15';
import * as estado from '../plan/estado.js?v=15';
import { combinar } from '../plan/listas.js?v=15';
import { corriendo, transcurrido, pantalla, seAcabo } from './tiempo.js?v=15';
import {
  empezar, pausar, terminar, empezarRapido, registrarRapido,
} from './acciones.js?v=15';
import { prepararAviso, alarma } from './aviso.js?v=15';
import {
  vivos, ponerDeInicio, prepararEditorRapidos, abrirEditorRapidos,
} from './rapidos.js?v=15';

const AVISO_TARDE = 90_000; // si ya se pasó hace más, no suena (al reabrir)

let llave = '';
let abiertos = []; // [{ bloque, item }]
const avisados = new Set();
let porEmpezar = null; // actividad esperando en "pasos"

export function prepararCrono() {
  prepararAviso();
  prepararEditorRapidos();
  $('corriendo').addEventListener('click', alClicCorriendo);
  $('rapidos').addEventListener('click', alClicRapido);
  $('horario-rapidos').addEventListener('click', alClicRegistrar);
  $('pasos-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    $('pasos').close();
    if (porEmpezar) iniciar(porEmpezar);
  });
  $('pasos-cancelar').addEventListener('click', () => $('pasos').close());
  $('pasos').addEventListener('close', () => { porEmpezar = null; });
  let revisado = false;
  estado.alCambiar((datos, nube) => {
    if (!revisado && nube === 'ok') {
      revisado = true;
      ponerDeInicio(datos.rapidos);
    }
    pintar(datos);
  });
  setInterval(tic, 1000);
}

// Al cambiar de cuenta.
export function reiniciarCrono() {
  llave = '';
  avisados.clear();
}

// ▶ desde una fila: si tiene pasos, primero se ven (decirlos en voz alta).
export function pedirEmpezar(item) {
  if (!item.pasos?.length) {
    iniciar(item);
    return;
  }
  porEmpezar = item;
  $('pasos-titulo').textContent = item.nombre;
  $('pasos-lista').replaceChildren(
    ...item.pasos.map((p) => el('li', { textContent: p })));
  $('pasos').showModal();
}

function iniciar(item) {
  const r = empezar(item, estado.leer().bloques);
  if (r === 'lleno') toast('Ya van 2 corriendo. Pausa una primero.');
}

// --- Pintar (solo cuando cambian los datos) ---
function pintar(datos) {
  const actividades = new Map(datos.actividades.map((a) => [a.id, a]));
  abiertos = corriendo(datos.bloques).map((bloque) => {
    const a = actividades.get(bloque.actividad);
    const item = a ? combinar(a, datos.plantillas)
      : { id: bloque.actividad, nombre: bloque.nombre };
    return { bloque, item };
  });
  const rapidos = vivos(datos.rapidos);
  const nueva = JSON.stringify([
    abiertos.map(({ bloque, item }) => [bloque.id, item.nombre]),
    rapidos.map((r) => [r.id, r.nombre, r.duracion]),
  ]);
  if (nueva !== llave) {
    llave = nueva;
    $('corriendo').replaceChildren(...abiertos.map(crearCorre));
    $('rapidos').replaceChildren(...rapidos.map(crearRapido), el('button', {
      type: 'button', className: 'rapido editar', textContent: '✎',
      ariaLabel: 'Editar botones rápidos',
    }));
    $('horario-rapidos').replaceChildren(...rapidos.map((r) => el('button', {
      type: 'button', className: 'rapido registrar', dataset: { id: r.id },
      textContent: `＋ ${r.nombre}${r.duracion ? ` ${r.duracion}′` : ''}`,
      title: 'Ya lo hice: queda terminando ahora',
    })));
  }
  $('corriendo').hidden = abiertos.length === 0;
  tic();
}

// Una sola línea por actividad: nombre, reloj, ⏸ y ✓.
function crearCorre({ bloque, item }) {
  const datos = { bloque: bloque.id, nombre: item.nombre };
  return el('li', { className: 'corre', dataset: datos },
    el('span', { className: 'corre-nombre', textContent: item.nombre }),
    el('span', { className: 'tiempo' }),
    el('button', {
      type: 'button', className: 'secundario pausa', textContent: '⏸',
      ariaLabel: `Pausa: ${item.nombre}`,
    }),
    el('button', {
      type: 'button', className: 'primario terminar', textContent: '✓',
      ariaLabel: `Terminar: ${item.nombre}`,
    }));
}

function crearRapido(r) {
  const min = r.duracion ? ` ${r.duracion}′` : '';
  return el('button', {
    type: 'button', className: 'rapido', dataset: { id: r.id },
    textContent: `▶ ${r.nombre}${min}`,
  });
}

// --- Cada segundo: solo el texto del reloj y la alarma ---
function tic() {
  const ahora = Date.now();
  const bloques = estado.leer().bloques;
  for (const { bloque, item } of abiertos) {
    const ms = transcurrido(bloques, item.id, ahora);
    const { texto, extra } = pantalla(ms, item.duracion);
    const span = document.querySelector(
      `#corriendo [data-bloque="${bloque.id}"] .tiempo`);
    if (span && span.textContent !== texto) span.textContent = texto;
    span?.classList.toggle('extra', extra);
    revisarAlarma(item, ms);
  }
}

function revisarAlarma(item, ms) {
  const clave = `${item.id}|${item.duracion}`;
  if (!seAcabo(ms, item.duracion) || avisados.has(clave)) return;
  avisados.add(clave);
  if (ms - item.duracion * 60_000 < AVISO_TARDE) alarma(item.nombre);
}

// --- Clics ---
function alClicCorriendo(ev) {
  const li = ev.target.closest('.corre');
  const a = li && abiertos.find((x) => x.bloque.id === li.dataset.bloque);
  if (!a) return;
  if (ev.target.matches('.pausa')) pausar(a.bloque);
  if (ev.target.matches('.terminar')) {
    terminar(a.item, estado.leer().bloques);
    toast(`✓ ${a.item.nombre}`);
  }
}

// ＋ (en el horario): registrar algo que ya se hizo, terminando ahora.
function alClicRegistrar(ev) {
  const b = ev.target.closest('.rapido.registrar');
  const r = b && vivos(estado.leer().rapidos).find((x) => x.id === b.dataset.id);
  if (!r) return;
  registrarRapido(r);
  toast(`✓ ${r.nombre} registrado · arrástralo para acomodarlo`);
}

function alClicRapido(ev) {
  const b = ev.target.closest('.rapido');
  if (!b) return;
  const datos = estado.leer();
  if (b.matches('.editar')) {
    abrirEditorRapidos(datos.rapidos);
    return;
  }
  const r = vivos(datos.rapidos).find((x) => x.id === b.dataset.id);
  if (r && empezarRapido(r, datos.bloques) === 'lleno') {
    toast('Ya van 2 corriendo. Pausa una primero.');
  }
}
