// Pantalla Planear: une datos, listas, filas, deslizar y editor.
// Un día se ve como Lista o como Horario (js/horario/).
import { $, el } from '../util/dom.js?v=8';
import { hoy, etiqueta, titulo } from '../util/fechas.js?v=8';
import { toast } from '../ui/toast.js?v=8';
import { ponerNube } from '../ui/nube.js?v=8';
import * as estado from './estado.js?v=8';
import {
  delDia, backlog, atrasadas, pendientes, porCategoria, categorias,
} from './listas.js?v=8';
import { crearFila } from './fila.js?v=8';
import { activarDeslizar, deslizando, recienDeslizado } from './deslizar.js?v=8';
import { crear, mover, palomear, destinoDerecha } from './acciones.js?v=8';
import { prepararDias, pintarDias } from './dias.js?v=8';
import { prepararEditor, abrirEditor } from './editor.js?v=8';
import {
  prepararHorario, pintarHorario, enfocarAhora, alAvanzar,
} from '../horario/vista.js?v=8';
import { conTiempo } from '../crono/tiempo.js?v=8';
import { pedirEmpezar } from '../crono/vista.js?v=8';
import { detener, moverRegistro } from '../crono/acciones.js?v=8';

const GUARDADA = 'nofakebreak.vista'; // 'lista' | 'horario'
// En la compu (pantalla ancha) se ven lista y horario a la vez.
const ANCHA = matchMedia('(min-width: 1000px)');
// Más ancha: además el backlog fijo a la izquierda.
const TRES = matchMedia('(min-width: 1200px)');

let hoyT = hoy();
let sel = hoyT; // 'AAAA-MM-DD' o 'backlog'
let items = new Map(); // id → lo que se ve ahora
let falta = false; // llegó un cambio mientras se deslizaba
let rapida = false; // ⚡ prendido en "agregar"
let vista = localStorage.getItem(GUARDADA) === 'horario' ? 'horario' : 'lista';

export function prepararPlan() {
  $('form-nueva').addEventListener('submit', agregar);
  $('btn-rapida').addEventListener('click', () => ponerRapida(!rapida));
  $('form-lado').addEventListener('submit', agregarAlLado);
  for (const ul of [$('lista'), $('lista-atrasadas'), $('lista-lado')]) {
    activarDeslizar(ul, { alDeslizar, puede, alSoltar: pintarSiFalta });
    ul.addEventListener('click', alClic);
  }
  prepararDias(elegir);
  prepararEditor();
  prepararHorario({ alPalomear: marcar, alAbrir: abrir, alMoverHecha });
  alAvanzar(pintarSoloHorario);
  $('vistas').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-vista]');
    if (b) ponerVista(b.dataset.vista);
  });
  estado.alCambiar((_, nube) => {
    ponerNube(nube);
    pintar();
  });
  for (const m of [ANCHA, TRES]) {
    m.addEventListener('change', () => {
      pintar();
      if (ANCHA.matches) enfocarAhora();
    });
  }
  setInterval(revisarDia, 60_000);
  document.addEventListener('visibilitychange', revisarDia);
}

// Al entrar con la cuenta; regresa la función para salir.
export function abrirPlan() {
  hoyT = hoy();
  sel = hoyT;
  pintar();
  if (ANCHA.matches) enfocarAhora();
  return estado.empezar();
}

function elegir(valor) {
  sel = valor;
  pintar();
  if (vista === 'horario' || ANCHA.matches) enfocarAhora();
}

// Cada rato con el horario de hoy abierto (lo sin hora empieza "ahora").
function pintarSoloHorario() {
  if (deslizando() || sel !== hoyT) return;
  pintarHorario(delHoyConTiempo(sel, estado.leer()), { fecha: sel, hoyT });
}

// Las de hoy llevan su tiempo del cronómetro (trabajado, corre).
function delHoyConTiempo(fecha, datos) {
  const lista = delDia(fecha, datos, hoyT);
  if (fecha !== hoyT) return lista;
  const ahora = Date.now();
  return lista.map((i) => conTiempo(i, datos.bloques, ahora));
}

// Arrastrar en el horario algo ya hecho: cambia cuándo fue.
function alMoverHecha(item, deltaMin) {
  if (!item?.hechaEn) return false;
  if (item.hechaEn + deltaMin * 60_000 > Date.now() + 60_000) {
    toast('No puede ser después de ahora.');
    return false;
  }
  moverRegistro(item, estado.leer().bloques, deltaMin);
  return true;
}

// Palomear; si se marca hecha, su cronómetro se detiene.
function marcar(item) {
  if (!item.hecha) detener(item.id, estado.leer().bloques);
  palomear(item);
}

function revisarDia() {
  if (hoy() === hoyT) return;
  if (sel === hoyT) sel = hoy();
  hoyT = hoy();
  pintar();
}

function pintarSiFalta() {
  if (falta) pintar();
}

function pintar() {
  if (deslizando()) {
    falta = true;
    return;
  }
  falta = false;
  const datos = estado.leer();
  const lado = TRES.matches; // backlog fijo a la izquierda
  if (lado && sel === 'backlog') sel = hoyT;
  const enBacklog = sel === 'backlog';
  const lista = enBacklog ? backlog(datos) : delHoyConTiempo(sel, datos);
  const dos = !enBacklog && ANCHA.matches; // lista + horario
  const conHorario = dos || (!enBacklog && vista === 'horario');
  const conLista = dos || !conHorario;
  const atr = sel === hoyT && conLista ? atrasadas(datos, hoyT) : [];
  const bl = lado ? backlog(datos) : [];
  items = new Map([...lista, ...atr, ...bl].map((i) => [i.id, i]));
  $('lado').hidden = !lado;
  $('planear').classList.toggle('tres', lado);
  if (lado) pintarLado(bl);

  pintarDias({
    sel, hoyT,
    conteo: (v) => (v === 'backlog' ? backlog(datos).length
      : pendientes(delDia(v, datos, hoyT))),
  });
  $('titulo-dia').textContent = enBacklog ? 'Backlog · sin fecha'
    : `${etiqueta(sel, hoyT)} · ${titulo(sel)}`;
  $('txt-nueva').placeholder = enBacklog
    ? 'Agregar al backlog' : `Agregar a ${etiqueta(sel, hoyT).toLowerCase()}`;
  $('vistas').hidden = enBacklog || dos;
  $('planear').classList.toggle('dos', dos);
  for (const b of $('vistas').querySelectorAll('[data-vista]')) {
    b.ariaPressed = String(b.dataset.vista === vista);
  }

  $('horario').hidden = !conHorario;
  $('horario-rapidos').hidden = sel !== hoyT;
  $('lista').hidden = !conLista;
  $('ayuda').hidden = !conLista;
  if (conHorario) pintarHorario(lista, { fecha: sel, hoyT });
  if (conLista) pintarLista(lista, enBacklog);
  $('vacio').hidden = lista.length > 0;
  $('atrasadas').hidden = atr.length === 0;
  $('n-atrasadas').textContent = String(atr.length);
  $('lista-atrasadas').replaceChildren(
    ...atr.map((i) => crearFila(i, { hoyT, conFecha: true })));
}

function pintarLista(lista, enBacklog) {
  if (!enBacklog) {
    const conPlay = sel === hoyT;
    $('lista').replaceChildren(
      ...lista.map((i) => crearFila(i, { hoyT, conPlay })));
    return;
  }
  $('lista').replaceChildren(...filasBacklog(lista, 'Hoy →'));
}

// Backlog agrupado por categoría; → lo pasa al día (hoy).
function filasBacklog(lista, derecha) {
  const hijos = [];
  for (const g of porCategoria(lista, estado.leer())) {
    hijos.push(el('li', {
      className: 'grupo', textContent: `${g.categoria} · ${g.items.length}`,
    }));
    for (const i of g.items) hijos.push(crearFila(i, { hoyT, derecha }));
  }
  return hijos;
}

// Compu: backlog a la izquierda; → lo manda al día que se ve.
function pintarLado(bl) {
  $('lado-titulo').textContent = `Backlog · ${bl.length}`;
  $('lista-lado').replaceChildren(
    ...filasBacklog(bl, `${etiqueta(sel, hoyT)} →`));
}

function agregarAlLado(ev) {
  ev.preventDefault();
  const txt = $('txt-lado');
  const nombre = txt.value.trim();
  if (!nombre) return;
  crear({ nombre, fecha: null });
  txt.value = '';
}

function ponerVista(v) {
  vista = v;
  localStorage.setItem(GUARDADA, v);
  pintar();
  if (v === 'horario') enfocarAhora();
}

const abrir = (item) => abrirEditor(item, hoyT, categorias(estado.leer()));

function ponerRapida(valor) {
  rapida = valor;
  $('btn-rapida').ariaPressed = String(valor);
}

function agregar(ev) {
  ev.preventDefault();
  const txt = $('txt-nueva');
  const nombre = txt.value.trim();
  if (!nombre) return;
  crear({ nombre, rapida, fecha: sel === 'backlog' ? null : sel });
  txt.value = '';
  ponerRapida(false);
}

function alClic(ev) {
  const li = ev.target.closest('.fila');
  const item = li && items.get(li.dataset.id);
  if (!item) return;
  if (ev.target.matches('.palomita')) {
    marcar(item);
    return;
  }
  if (ev.target.matches('button.play')) {
    pedirEmpezar(item);
    return;
  }
  if (!recienDeslizado()) abrir(item);
}

// En el backlog no se puede deslizar a la izquierda.
function puede(dir, li) {
  return dir === 'derecha' || !!items.get(li.dataset.id)?.fecha;
}

function alDeslizar(dir, li) {
  const item = items.get(li.dataset.id);
  if (!item) return;
  // Del backlog de la izquierda (compu) va al día que se ve.
  const alDia = !item.fecha && TRES.matches && sel !== 'backlog';
  const destino = dir !== 'derecha' ? null
    : alDia ? sel : destinoDerecha(item, hoyT);
  const deshacer = mover(item, destino);
  if (!deshacer) return;
  const texto = destino ? `→ ${etiqueta(destino, hoyT)}` : '← Backlog';
  toast(`${item.nombre} ${texto}`, { accion: 'Deshacer', alAccion: deshacer });
}
