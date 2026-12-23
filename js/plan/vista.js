// Pantalla Planear: une datos, listas, filas, deslizar y editor.
// Un día se ve como Lista o como Horario (js/horario/).
import { $, el } from '../util/dom.js?v=33';
import { hoy, etiqueta, titulo } from '../util/fechas.js?v=33';
import { toast } from '../ui/toast.js?v=33';
import { alDejarPicado } from '../ui/picado.js?v=33';
import { ponerNube } from '../ui/nube.js?v=33';
import * as estado from './estado.js?v=33';
import {
  delDia, backlog, atrasadas, pendientes, porCategoria, categorias,
  SIN_CATEGORIA, resuelta,
} from './listas.js?v=33';
import { agendadas } from './agendadas.js?v=33';
import { minimizada, alternar, abrirCategoria } from './minimizar.js?v=33';
import { crearFila } from './fila.js?v=33';
import { guardadas, colores, paraElegir } from './categorias.js?v=33';
import {
  pintarChips, elegidaEn, activarChips, apagarChips, parpadear,
} from './chips-cat.js?v=33';
import { activarDeslizar, deslizando, recienDeslizado } from './deslizar.js?v=33';
import { activarLevantar } from './levantar.js?v=33';
import { comoElDia, nuevoOrden } from './orden.js?v=33';
import { paraReset, alSoltar, fija, RESET } from './acomodar.js?v=33';
import {
  crear, mover, palomear, destinoDerecha, ponerHora, ponerDuracion,
  reordenar, ponerCategoria, ponerEstrella, asegurarCategorias,
  ponerDescanso, ponerDelDia, crearConDetalle,
} from './acciones.js?v=33';
import { puedeDescansar, DESCANSOS } from '../objetivos/semana.js?v=33';
import { activarSoltar, soltando } from './soltar.js?v=33';
import { prepararDuracion, preguntarDuracion } from './duracion.js?v=33';
import { duracionDe, aHora, FIN } from '../horario/proyeccion.js?v=33';
import { prepararDias, pintarDias } from './dias.js?v=33';
import { prepararEditor, abrirEditor } from './editor.js?v=33';
import {
  prepararHorario, pintarHorario, enfocarAhora, alAvanzar,
} from '../horario/vista.js?v=33';
import { detener, moverRegistro } from '../crono/acciones.js?v=33';

const GUARDADA = 'nofakebreak.vista'; // 'lista' | 'horario'
// En la compu (pantalla ancha) se ven lista y horario a la vez.
const ANCHA = matchMedia('(min-width: 1000px)');
// Más ancha (o iPad horizontal): además el backlog a la izquierda.
const TRES = matchMedia(
  '(min-width: 1200px), (min-width: 1000px) and (orientation: landscape)');
// Con mouse se arrastra (HTML5) en vez de deslizar.
const MOUSE = matchMedia('(pointer: fine)');
const OCULTAR = 'nofakebreak.ocultarHechas'; // '1' = ocultas
const SEMANA = 'nofakebreak.soloSemana'; // '1' = backlog solo con ★
const AGENDADAS = 'nofakebreak.verAgendadas'; // '1' = en vez del backlog

let hoyT = hoy();
let sel = hoyT; // 'AAAA-MM-DD' o 'backlog'
let items = new Map(); // id → lo que se ve ahora
let enLista = []; // la lista del día como se ve (para reordenar)
let falta = false; // llegó un cambio mientras se deslizaba
let rapida = false; // ⚡ prendido en "agregar"
let vista = localStorage.getItem(GUARDADA) === 'horario' ? 'horario' : 'lista';
let ocultas = localStorage.getItem(OCULTAR) === '1';
let soloSemana = localStorage.getItem(SEMANA) === '1';
let verAgendadas = localStorage.getItem(AGENDADAS) === '1';

export function prepararPlan() {
  $('form-nueva').addEventListener('submit', agregar);
  $('btn-rapida').addEventListener('click', () => ponerRapida(!rapida));
  activarChips($('cats-nueva'));
  activarChips($('cats-lado'));
  $('form-lado').addEventListener('submit', agregarAlLado);
  // Dejar picado "Agregar" (o el + del backlog): con más detalle.
  alDejarPicado($('form-nueva').querySelector('.primario'),
    () => detallar('nueva', sel === 'backlog' ? null : sel));
  alDejarPicado($('form-lado').querySelector('.primario'),
    () => detallar('lado', null));
  for (const ul of [$('lista'), $('lista-atrasadas'), $('lista-lado')]) {
    activarDeslizar(ul, { alDeslizar, puede, alSoltar: pintarSiFalta });
    ul.addEventListener('click', alClic);
  }
  activarSoltar($('planear'), {
    dia: () => sel, alSoltar: alSoltarItem, terminado: pintarSiFalta,
    largoDe: (id) => duracionDe(items.get(id) ?? {}),
  });
  prepararDuracion();
  // Dedo (o mouse en pantalla angosta): presionar y mover.
  activarLevantar($('planear'), { dia: () => sel });
  for (const b of document.querySelectorAll('.filtro-semana')) {
    b.addEventListener('click', () => {
      soloSemana = !soloSemana;
      localStorage.setItem(SEMANA, soloSemana ? '1' : '0');
      pintar();
    });
  }
  for (const b of document.querySelectorAll('.ver-agendadas')) {
    b.addEventListener('click', () => {
      verAgendadas = !verAgendadas;
      localStorage.setItem(AGENDADAS, verAgendadas ? '1' : '0');
      pintar();
    });
  }
  $('btn-reset').addEventListener('click', resetDia);
  $('btn-hechas').addEventListener('click', () => {
    ocultas = !ocultas;
    localStorage.setItem(OCULTAR, ocultas ? '1' : '0');
    pintar();
  });
  prepararDias(elegir);
  prepararEditor();
  prepararHorario({ alPalomear: marcar, alAbrir: abrir, alMoverHecha });
  alAvanzar(pintarSoloHorario);
  $('vistas').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-vista]');
    if (b) ponerVista(b.dataset.vista);
  });
  estado.alCambiar((datos, nube) => {
    ponerNube(nube);
    if (nube === 'ok') asegurarCategorias(datos);
    pintar();
  });
  for (const m of [ANCHA, TRES, MOUSE]) {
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
  if (deslizando() || soltando() || sel !== hoyT) return;
  const datos = estado.leer();
  pintarHorario(delDia(sel, datos, hoyT),
    { fecha: sel, hoyT, colores: colores(datos.categorias) });
  marcarArrastrables();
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

// 💤 Día de descanso: solo DESCANSOS a la semana.
function alternarDescanso(item) {
  const datos = estado.leer();
  if (!item.descanso && !puedeDescansar(item.fecha, datos)) {
    toast(`Ya usaste tus ${DESCANSOS} descansos de esta semana.`);
    return;
  }
  if (!item.descanso) detener(item.id, datos.bloques);
  ponerDescanso(item, !item.descanso);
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
  if (deslizando() || soltando()) {
    falta = true;
    return;
  }
  falta = false;
  const datos = estado.leer();
  const lado = TRES.matches; // backlog fijo a la izquierda
  if (lado && sel === 'backlog') sel = hoyT;
  const enBacklog = sel === 'backlog';
  // El backlog o, con el botón, lo 📅 agendado.
  const enEspera = lado || enBacklog ? (verAgendadas
    ? agendadas(datos, hoyT, minutoAhora()) : backlog(datos)) : [];
  const lista = enBacklog ? enEspera : delDia(sel, datos, hoyT);
  const dos = !enBacklog && ANCHA.matches; // lista + horario
  const conHorario = dos || (!enBacklog && vista === 'horario');
  const conLista = dos || !conHorario;
  const atr = sel === hoyT && conLista ? atrasadas(datos, hoyT) : [];
  const bl = lado ? enEspera : [];
  items = new Map([...bl, ...lista, ...atr].map((i) => [i.id, i]));
  $('lado').hidden = !lado;
  $('planear').classList.toggle('tres', lado);
  if (lado) pintarLado(bl);
  pintarFiltroSemana(enEspera);
  pintarBotonAgendadas(enBacklog);

  pintarDias({
    sel, hoyT,
    conteo: (v) => (v === 'backlog' ? backlog(datos).length
      : pendientes(delDia(v, datos, hoyT))),
  });
  $('titulo-dia').textContent = enBacklog
    ? (verAgendadas ? `Agendadas · ${lista.length}` : 'Backlog · sin fecha')
    : `${etiqueta(sel, hoyT)} · ${titulo(sel)}`;
  $('txt-nueva').placeholder = enBacklog
    ? 'Agregar al backlog' : `Agregar a ${etiqueta(sel, hoyT).toLowerCase()}`;
  $('vistas').hidden = enBacklog || dos;
  $('planear').classList.toggle('dos', dos);
  for (const b of $('vistas').querySelectorAll('[data-vista]')) {
    b.ariaPressed = String(b.dataset.vista === vista);
  }

  $('horario').hidden = !conHorario;
  $('lista').hidden = !conLista;
  $('ayuda').hidden = !conLista;
  if (conHorario) {
    pintarHorario(lista,
      { fecha: sel, hoyT, colores: colores(datos.categorias) });
  }
  const hechas = conLista ? lista.filter(resuelta).length : 0;
  // La lista sigue al día: las de hora en su hora, las demás en orden.
  const delDiaEnOrden = enBacklog ? lista
    : comoElDia(lista, sel, sel === hoyT ? minutoAhora() : null);
  const visibles = enBacklog ? deLaSemana(lista) : ocultas
    ? delDiaEnOrden.filter((i) => !resuelta(i)) : delDiaEnOrden;
  enLista = enBacklog ? [] : visibles;
  if (conLista) pintarLista(visibles, enBacklog);
  pintarBotonHechas(hechas);
  pintarCatsNueva(datos);
  $('btn-reset').hidden = enBacklog || paraReset(lista).length === 0;
  $('vacio').hidden = visibles.length > 0;
  $('vacio').textContent = !lista.length
    ? (enBacklog && verAgendadas ? NADA_AGENDADO : 'Nada aquí todavía.')
    : enBacklog ? 'Ninguna con ★ para esta semana.' : 'Todo hecho ✓';
  $('ayuda').textContent = conMouse()
    ? 'Arrastra al backlog, a otro día o al horario · clic para editar'
    : 'Desliza → mañana · ← backlog · mantén presionada para moverla'
      + ' · toca para editar';
  $('atrasadas').hidden = atr.length === 0;
  $('n-atrasadas').textContent = String(atr.length);
  $('lista-atrasadas').replaceChildren(
    ...atr.map((i) => crearFila(i,
      { hoyT, conFecha: true, colores: colores(datos.categorias) })));
  marcarArrastrables();
}

// Casillas de categoría bajo "Agregar" (se queda la que estaba).
function pintarCatsNueva(datos) {
  const nombres = opcionesCat(datos);
  const cs = colores(datos.categorias);
  for (const caja of [$('cats-nueva'), $('cats-lado')]) {
    pintarChips(caja, nombres, cs, elegidaEn(caja));
  }
}

// Sin categoría no se agrega: aviso y las casillas parpadean.
function sinCategoria(caja) {
  toast('Elige una categoría (o Otros).');
  parpadear(caja);
}

const opcionesCat = (datos) => paraElegir(categorias(datos), datos.categorias);

// "Ocultar hechas (3)" / "Mostrar hechas (3)": se recuerda.
function pintarBotonHechas(n) {
  const b = $('btn-hechas');
  b.hidden = n === 0;
  b.ariaPressed = String(ocultas);
  b.textContent = `${ocultas ? 'Mostrar' : 'Ocultar'} hechas (${n})`;
}

// Compu con mouse: lo que se puede agarrar y soltar en otro lado.
const conMouse = () => ANCHA.matches && MOUSE.matches;

function marcarArrastrables() {
  const si = conMouse();
  const filas = $('planear').querySelectorAll(
    '#lista .fila, #lista-lado .fila, #lista-atrasadas .fila');
  for (const f of filas) f.draggable = si;
  for (const b of $('horario-bloques').querySelectorAll('.bloque')) {
    b.draggable = si && !b.matches('.arrastrable, .traslado');
  }
}

// Soltar (compu): al backlog, a un día o en el horario a una hora.
async function alSoltarItem({
  id, a, fecha, hora, pos, categoria, desdeHorario,
}) {
  const item = items.get(id);
  if (!item) return;
  if (a === 'backlog') {
    alBacklog(item, categoria, pos);
    return;
  }
  if (a === 'horario') {
    await soltarEnHorario(item, fecha, hora);
    return;
  }
  const destino = a === 'backlog' ? null : fecha;
  const mismoDia = destino === (item.fecha ?? null);
  // Del horario a la lista del mismo día: si cayó en un lugar, toma la
  // hora de ese lugar; si no, se queda sin hora.
  if (desdeHorario && mismoDia && pos === undefined) {
    if (!item.hora) return;
    const deshacer = ponerHora(item, destino, null);
    if (pos !== undefined) {
      ordenarEn({ ...item, hora: null, virtual: false }, pos, true);
    }
    toast(`${item.nombre} · sin hora`,
      { accion: 'Deshacer', alAccion: deshacer });
    return;
  }
  if (mismoDia) {
    if (pos !== undefined) ordenarEn(item, pos);
    return;
  }
  const deshacer = mover(item, destino);
  if (!deshacer) return;
  // De otro día o del backlog: cae donde se soltó (con esa hora).
  if (pos !== undefined) {
    ordenarEn({ ...item, fecha: destino, virtual: false }, pos, true);
  }
  const texto = destino ? `→ ${etiqueta(destino, hoyT)}` : '← Backlog';
  toast(`${item.nombre} ${texto}`, { accion: 'Deshacer', alAccion: deshacer });
}

// Al backlog. Si cayó en un grupo: toma esa categoría y ese lugar.
function alBacklog(item, categoria, pos) {
  const deshacer = [];
  if (item.fecha) deshacer.push(mover(item, null));
  const real = { ...item, fecha: null, virtual: false };
  // Con el filtro ★ prendido, lo que cae al backlog lleva ★.
  if (soloSemana && !item.estrella) {
    ponerEstrella(real, true);
    real.estrella = true;
    deshacer.push(() => ponerEstrella(real, false));
  }
  const actual = item.categoria?.trim() || SIN_CATEGORIA;
  const cambia = !!categoria && categoria !== actual;
  if (cambia) {
    const nueva = categoria === SIN_CATEGORIA ? null : categoria;
    deshacer.push(ponerCategoria(real, nueva));
  }
  if (categoria && pos !== undefined) {
    const grupo = backlog(estado.leer()).filter((i) => i.id !== item.id
      && (i.categoria?.trim() || SIN_CATEGORIA) === categoria);
    const porId = new Map(grupo.map((i) => [i.id, i]));
    // Las ★ van primero: el lugar cuenta entre las de su mismo tipo.
    const igual = (i) => !!i.estrella === !!real.estrella;
    for (const [id, orden] of nuevoOrden(real, grupo, pos, igual)) {
      reordenar(id === item.id ? real : porId.get(id), orden);
    }
  }
  if (!deshacer.length) return;
  const texto = item.fecha ? '← Backlog' : '→';
  toast(`${item.nombre} ${texto}${cambia ? ` ${categoria}` : ''}`, {
    accion: 'Deshacer',
    alAccion: () => deshacer.forEach((fn) => fn?.()),
  });
}

// Reordenar a mano (mouse o dedo): la lista manda en el horario. Toma
// la hora de ese lugar (empieza donde acaba la de arriba) y recorre las
// de abajo (js/plan/acomodar.js). Las 🔒 no se mueven de la lista y
// las hechas van al final.
function ordenarEn(item, pos, callado = false) {
  if (!item) return;
  const ahi = enLista.findIndex((i) => i.id === item.id);
  if (ahi === pos) return; // la dejó donde estaba
  if (resuelta(item) || fija(item)) {
    if (!callado) {
      toast(resuelta(item) ? 'Las hechas van al final.'
        : '🔒 Tiene candado: no se mueve (cámbiala en el horario).');
    }
    return;
  }
  const resto = enLista.filter((i) => i.id !== item.id);
  const ahora = sel === hoyT ? minutoAhora() : null;
  const cambios = alSoltar(item, resto, pos, { fecha: sel, ahora });
  const orden = nuevoOrden(item, resto, pos, (i) => !resuelta(i))
    .get(item.id);
  const deshacer = cambios.map((c) => ponerDelDia(c.item,
    { hora: c.hora < FIN ? hhmm(c.hora) : null },
    c.item === item && orden !== undefined ? { orden } : {}));
  const hora = cambios[0].hora < FIN ? aHora(cambios[0].hora) : 'madrugada';
  const mas = cambios.length > 1 ? ` · ${cambios.length - 1} se recorren` : '';
  toast(`${item.nombre} · ${hora}${mas}`, {
    accion: 'Deshacer', alAccion: () => deshacer.forEach((fn) => fn()),
  });
}

// 'HH:MM' como el <input type=time> del editor.
const hhmm = (min) => aHora(min).padStart(5, '0');

// ↺ Reset: sin hora y a 30 min, en el orden de la lista (las 🔒 y las
// 🔁 se quedan). Se acomodan solas desde ahora, una tras otra.
function resetDia() {
  if (sel === 'backlog') return;
  const lista = paraReset(enLista);
  if (!lista.length) return;
  const base = Math.min(...lista.map((i) => i.orden ?? 0));
  const deshacer = lista.map((i, k) => ponerDelDia(i,
    { hora: null, duracion: RESET }, { orden: base + k * 1000 }));
  toast(`↺ Reset: ${lista.length} sin hora y a ${RESET} min`, {
    accion: 'Deshacer', alAccion: () => deshacer.forEach((fn) => fn()),
  });
}

function minutoAhora() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

// Empieza a esa hora; si no tiene duración, la pregunta enseguida.
async function soltarEnHorario(item, fecha, hora) {
  if (item.hora === hora && item.fecha === fecha) return;
  const deshacer = ponerHora(item, fecha, hora);
  if (!item.duracion && !item.rapida) {
    const min = await preguntarDuracion(item.nombre);
    // Ya tiene su documento (si era un día 🔁 virtual).
    if (min) ponerDuracion({ ...item, virtual: false, fecha }, min);
  }
  toast(`${item.nombre} · ${hora}`,
    { accion: 'Deshacer', alAccion: deshacer });
}

function pintarLista(lista, enBacklog) {
  if (!enBacklog) {
    const cs = colores(estado.leer().categorias);
    $('lista').replaceChildren(
      ...lista.map((i) => crearFila(i,
        { hoyT, colores: cs, conDescanso: true })));
    return;
  }
  $('lista').replaceChildren(...filasEnEspera(lista, 'Hoy →'));
}

const NADA_AGENDADO = 'Nada agendado todavía.';

// 📅 Agendadas: por categoría, cada una en orden de tiempo.
function filasEnEspera(lista, derecha) {
  return verAgendadas
    ? filasPorCategoria(lista, [], { derecha: '+1 día →', conFecha: true })
    : filasBacklog(lista, derecha);
}

// Backlog agrupado por categoría; → lo pasa al día (hoy). Cada
// categoría con su color; las guardadas se ven aunque estén vacías
// (menos con el filtro ★ Semana).
function filasBacklog(lista, derecha) {
  const fijas = soloSemana ? [] : guardadas(estado.leer().categorias);
  return filasPorCategoria(lista, fijas, { derecha, conEstrella: true });
}

function filasPorCategoria(lista, fijas, opciones) {
  const datos = estado.leer();
  const color = colores(datos.categorias);
  const hijos = [];
  for (const g of porCategoria(lista, datos, fijas)) {
    const c = color.get(g.categoria);
    const cerrada = minimizada(g.categoria);
    const titulo = el('li', {
      className: 'grupo' + (g.items.length ? '' : ' vacio-grupo'),
      dataset: { categoria: g.categoria },
    }, el('button', {
      type: 'button', className: 'grupo-boton',
      ariaExpanded: String(!cerrada), title: 'Minimizar o abrir',
    }, el('span', { className: 'cat-punto', ariaHidden: 'true' }),
    `${g.categoria} · ${g.items.length}`));
    if (c) titulo.style.setProperty('--cat', c);
    hijos.push(titulo);
    if (cerrada) continue; // solo el título con su cuenta
    for (const i of g.items) {
      const f = crearFila(i, { hoyT, ...opciones });
      if (c) {
        f.style.setProperty('--cat', c);
        f.classList.add('con-cat');
      }
      hijos.push(f);
    }
  }
  return hijos;
}

// Compu: backlog (o 📅 agendadas) a la izquierda; → lo manda al día que se ve.
function pintarLado(bl) {
  $('lado-titulo').textContent = `${
    verAgendadas ? 'Agendadas' : 'Backlog'} · ${bl.length}`;
  const visibles = deLaSemana(bl);
  $('lista-lado').replaceChildren(
    ...filasEnEspera(visibles, `${etiqueta(sel, hoyT)} →`));
  if (!visibles.length && (bl.length || verAgendadas)) {
    $('lista-lado').append(el('li', {
      className: 'tenue vacio',
      textContent: verAgendadas ? NADA_AGENDADO
        : 'Ninguna con ★ para esta semana.',
    }));
  }
}

// Filtro ★ Semana: el backlog solo con las de esta semana.
const deLaSemana = (bl) => (soloSemana && !verAgendadas
  ? bl.filter((i) => i.estrella) : bl);

// Viendo las agendadas no se agrega al backlog ni aplica el ★; y
// soltar ahí no hace nada (soltar.js lee `data-agendadas`).
function pintarBotonAgendadas(enBacklog) {
  for (const b of document.querySelectorAll('.ver-agendadas')) {
    b.ariaPressed = String(verAgendadas);
    b.textContent = verAgendadas ? '← Backlog' : '📅 Agendadas';
  }
  $('planear').toggleAttribute('data-agendadas', verAgendadas);
  $('agendadas-dia').hidden = !enBacklog;
  $('semana-dia').hidden = !enBacklog || verAgendadas;
  for (const id of ['semana-lado', 'form-lado', 'cats-lado']) {
    $(id).hidden = verAgendadas;
  }
  for (const id of ['form-nueva', 'cats-nueva']) {
    $(id).hidden = enBacklog && verAgendadas;
  }
}

function pintarFiltroSemana(bl) {
  const n = bl.filter((i) => i.estrella).length;
  for (const b of document.querySelectorAll('.filtro-semana')) {
    b.ariaPressed = String(soloSemana);
    b.textContent = `★ Semana · ${n}`;
  }
}

function agregarAlLado(ev) {
  ev.preventDefault();
  const txt = $('txt-lado');
  const nombre = txt.value.trim();
  if (!nombre) return;
  const categoria = elegidaEn($('cats-lado'));
  if (!categoria) {
    sinCategoria($('cats-lado'));
    return;
  }
  abrirCategoria(categoria); // que se vea lo que agregó
  // Con el filtro ★ prendido, lo nuevo ya lleva ★ (si no, se escondería).
  crear({
    nombre, fecha: null, categoria,
    ...(soloSemana ? { estrella: true } : {}),
  });
  txt.value = '';
  apagarChips($('cats-lado'));
}

function ponerVista(v) {
  vista = v;
  localStorage.setItem(GUARDADA, v);
  pintar();
  if (v === 'horario') enfocarAhora();
}

const abrir = (item) => {
  const datos = estado.leer();
  abrirEditor(item, hoyT, opcionesCat(datos), colores(datos.categorias));
};

// Abre el editor con lo que ya se escribió. Se crea hasta "Guardar";
// con "Cancelar" lo escrito se queda como estaba. cual: 'nueva' | 'lado'.
function detallar(cual, fecha) {
  const datos = estado.leer();
  const txt = $(`txt-${cual}`);
  const cats = $(`cats-${cual}`);
  const nueva = {
    nombre: txt.value.trim(), fecha, categoria: elegidaEn(cats),
    rapida: cual === 'nueva' && rapida,
  };
  abrirEditor(nueva, hoyT, opcionesCat(datos), colores(datos.categorias),
    (c) => {
      const alBl = !c.fecha && !c.regla;
      if (alBl) abrirCategoria(c.categoria); // que se vea
      crearConDetalle(c, hoyT, alBl && soloSemana ? { estrella: true } : {});
      txt.value = '';
      apagarChips(cats);
      if (cual === 'nueva') ponerRapida(false);
    });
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
  const enBl = sel === 'backlog';
  const categoria = elegidaEn($('cats-nueva'));
  if (!categoria) {
    sinCategoria($('cats-nueva'));
    return;
  }
  if (enBl) abrirCategoria(categoria); // que se vea lo que agregó
  crear({
    nombre, rapida, fecha: enBl ? null : sel, categoria,
    ...(enBl && soloSemana ? { estrella: true } : {}),
  });
  txt.value = '';
  ponerRapida(false);
  apagarChips($('cats-nueva'));
}

function alClic(ev) {
  const grupo = ev.target.closest('.grupo');
  if (grupo) {
    alternar(grupo.dataset.categoria);
    pintar();
    return;
  }
  const li = ev.target.closest('.fila');
  const item = li && items.get(li.dataset.id);
  if (!item) return;
  if (ev.target.matches('.palomita')) {
    marcar(item);
    return;
  }
  if (ev.target.matches('button.caja-descanso')) {
    alternarDescanso(item);
    return;
  }
  if (ev.target.matches('button.estrella')) {
    ponerEstrella(item, !item.estrella);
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
