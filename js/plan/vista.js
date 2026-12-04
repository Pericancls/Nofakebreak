// Pantalla Planear: une datos, listas, filas, deslizar y editor.
import { $ } from '../util/dom.js?v=2';
import { hoy, etiqueta, titulo } from '../util/fechas.js?v=2';
import { toast } from '../ui/toast.js?v=2';
import { ponerNube } from '../ui/nube.js?v=2';
import * as estado from './estado.js?v=2';
import { delDia, backlog, atrasadas, pendientes } from './listas.js?v=2';
import { crearFila } from './fila.js?v=2';
import { activarDeslizar, deslizando, recienDeslizado } from './deslizar.js?v=2';
import { crear, mover, palomear, destinoDerecha } from './acciones.js?v=2';
import { prepararDias, pintarDias } from './dias.js?v=2';
import { prepararEditor, abrirEditor } from './editor.js?v=2';

let hoyT = hoy();
let sel = hoyT; // 'AAAA-MM-DD' o 'backlog'
let items = new Map(); // id → lo que se ve ahora
let falta = false; // llegó un cambio mientras se deslizaba
let rapida = false; // ⚡ prendido en "agregar"

export function prepararPlan() {
  $('form-nueva').addEventListener('submit', agregar);
  $('btn-rapida').addEventListener('click', () => ponerRapida(!rapida));
  for (const ul of [$('lista'), $('lista-atrasadas')]) {
    activarDeslizar(ul, { alDeslizar, puede, alSoltar: pintarSiFalta });
    ul.addEventListener('click', alClic);
  }
  prepararDias(elegir);
  prepararEditor();
  estado.alCambiar((_, nube) => {
    ponerNube(nube);
    pintar();
  });
  setInterval(revisarDia, 60_000);
  document.addEventListener('visibilitychange', revisarDia);
}

// Al entrar con la cuenta; regresa la función para salir.
export function abrirPlan() {
  hoyT = hoy();
  sel = hoyT;
  pintar();
  return estado.empezar();
}

function elegir(valor) {
  sel = valor;
  pintar();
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
  const lista = sel === 'backlog' ? backlog(datos) : delDia(sel, datos, hoyT);
  const atr = sel === hoyT ? atrasadas(datos, hoyT) : [];
  items = new Map([...lista, ...atr].map((i) => [i.id, i]));

  pintarDias({
    sel, hoyT,
    conteo: (v) => (v === 'backlog' ? backlog(datos).length
      : pendientes(delDia(v, datos, hoyT))),
  });
  $('titulo-dia').textContent = sel === 'backlog' ? 'Backlog · sin fecha'
    : `${etiqueta(sel, hoyT)} · ${titulo(sel)}`;
  $('txt-nueva').placeholder = sel === 'backlog'
    ? 'Agregar al backlog' : `Agregar a ${etiqueta(sel, hoyT).toLowerCase()}`;

  $('lista').replaceChildren(...lista.map((i) => crearFila(i, { hoyT })));
  $('vacio').hidden = lista.length > 0;
  $('atrasadas').hidden = atr.length === 0;
  $('n-atrasadas').textContent = String(atr.length);
  $('lista-atrasadas').replaceChildren(
    ...atr.map((i) => crearFila(i, { hoyT, conFecha: true })));
}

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
    palomear(item);
    return;
  }
  if (!recienDeslizado()) abrirEditor(item, hoyT);
}

// En el backlog no se puede deslizar a la izquierda.
function puede(dir, li) {
  return dir === 'derecha' || !!items.get(li.dataset.id)?.fecha;
}

function alDeslizar(dir, li) {
  const item = items.get(li.dataset.id);
  if (!item) return;
  const destino = dir === 'derecha' ? destinoDerecha(item, hoyT) : null;
  const deshacer = mover(item, destino);
  if (!deshacer) return;
  const texto = destino ? `→ ${etiqueta(destino, hoyT)}` : '← Backlog';
  toast(`${item.nombre} ${texto}`, { accion: 'Deshacer', alAccion: deshacer });
}
