// Pantalla Registro: calendario del mes, la tira de 24 h con el color
// de cada actividad y su tiempo, y la línea del día (de 5:00, o antes
// si hubo algo, a 24:00) con lo que sí se hizo. Abajo, lo planeado que
// no se hizo. Tocar un bloque abre su editor; arrastrarlo lo acomoda.
import { $, el } from '../util/dom.js?v=17';
import { hoy, aFecha, aTexto, etiqueta, titulo } from '../util/fechas.js?v=17';
import * as estado from '../plan/estado.js?v=17';
import { delDia } from '../plan/listas.js?v=17';
import { aHora } from '../horario/proyeccion.js?v=17';
import {
  tramos, minutos, porDia, semanas, duracionTexto, bloquesV1, porActividad,
  inicioVista,
} from './dia.js?v=17';
import { prepararEditorBloque, abrirEditorBloque } from './editor.js?v=17';
import {
  activarArrastrar, arrastrando, recienArrastrado,
} from '../ui/arrastrar.js?v=17';
import { moverBloque } from '../crono/acciones.js?v=17';
import { toast } from '../ui/toast.js?v=17';

const PX = 1; // px por minuto
// Un color por actividad (en el orden en que aparecen en el día).
// Más de 8 actividades: las demás van en gris.
const COLORES = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b',
  '#0aac23', '#9887ef', '#eb6263'];
const GRIS = '#8b97a3';
const LLENO = 10 * 60; // min: barrita del calendario llena
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

let sel = hoy();
let mes = null; // [anio, mes]
let llave = '';
let porId = new Map(); // id de bloque → bloque
let base = 5 * 60; // minuto desde el que se dibuja el día

const visible = () => !$('registro').hidden;

export function prepararRegistro() {
  $('reg-cal').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-fecha]');
    if (!b || b.disabled) return;
    sel = b.dataset.fecha;
    pintar();
  });
  $('reg-antes').addEventListener('click', () => moverMes(-1));
  $('reg-despues').addEventListener('click', () => moverMes(1));
  $('reg-bloques').addEventListener('click', (ev) => {
    const d = ev.target.closest('.bloque[data-bloque]');
    const b = d && porId.get(d.dataset.bloque);
    if (b && !recienArrastrado()) abrirEditorBloque(b);
  });
  activarArrastrar($('reg-bloques'), {
    selector: '.bloque.arrastrable', px: PX, paso: 5,
    alMover: (b, d) => {
      b.querySelector('.b-hora').textContent = horas(+b.dataset.ini + d,
        +b.dataset.fin + d);
    },
    alSoltar: soltarBloque,
  });
  prepararEditorBloque();
  estado.alCambiar(() => { if (visible() && !arrastrando()) pintar(); });
  setInterval(() => {
    if (visible() && sel === hoy() && !arrastrando()) pintar();
  }, 30_000);
}

// Al entrar a la pantalla.
export function abrirRegistro() {
  if (sel > hoy()) sel = hoy();
  const d = aFecha(sel);
  mes = [d.getFullYear(), d.getMonth()];
  llave = '';
  pintar();
}

// Soltar un bloque arrastrado: se mueve (no puede pasar de ahora).
function soltarBloque(div, deltaMin) {
  const b = porId.get(div.dataset.bloque);
  if (!b?.fin) return false;
  if (b.fin + deltaMin * 60_000 > Date.now() + 60_000) {
    toast('No puede ser después de ahora.');
    return false;
  }
  const a = estado.leer().actividades.find((x) => x.id === b.actividad);
  moverBloque(b, a, deltaMin);
  return true;
}

const horas = (ini, fin) =>
  `${aHora(ini)}–${aHora(fin)} · ${duracionTexto(fin - ini)}`;

function moverMes(n) {
  const d = new Date(mes[0], mes[1] + n, 1);
  mes = [d.getFullYear(), d.getMonth()];
  pintar();
}

function pintar() {
  const datos = estado.leer();
  const ahora = Date.now();
  const hoyT = hoy();
  const viejos = bloquesV1(datos.historial);
  pintarCalendario(porDia(datos.bloques, ahora), porDia(viejos, ahora), hoyT);

  const lista = tramos([...datos.bloques, ...viejos], sel, ahora);
  const plan = delDia(sel, datos, hoyT);
  const hechas = plan.filter((i) => i.hecha);
  const no = plan.filter((i) => !i.hecha);
  porId = new Map(lista.filter((t) => !t.bloque.v1)
    .map((t) => [t.bloque.id, t.bloque]));

  $('reg-titulo').textContent = `${etiqueta(sel, hoyT)} · ${titulo(sel)}`;
  pintarResumen(minutos(lista), hechas.length, plan.length,
    lista.some((t) => t.bloque.v1));
  const color = colores(lista);
  pintarTira(lista, color);
  pintarLeyenda(lista, color, datos);

  const conBloque = new Set(lista.map((t) => t.bloque.actividad));
  const marcas = hechas.filter((i) => !conBloque.has(i.id))
    .map((i) => marca(i, sel)).filter(Boolean);
  const nueva = JSON.stringify([sel, lista.map(firma), marcas]);
  if (nueva !== llave) {
    llave = nueva;
    ponerHoras(inicioVista([...lista, ...marcas.map((m) => ({ ini: m.ini }))]));
    $('reg-bloques').replaceChildren(
      ...lista.map((t) => crearTramo(t, color)), ...marcas.map(crearMarca));
  }
  pintarAhora(sel === hoyT);
  pintarNoHecho(no, sel === hoyT);
}

// El día completo, sin scroll adentro: de `desde` a 24:00.
function ponerHoras(desde) {
  base = desde;
  const l = [];
  for (let m = desde; m < 24 * 60; m += 60) {
    l.push(el('div', { className: 'hora', textContent: aHora(m), style: `top:${y(m)}px` }));
  }
  $('reg-horas').replaceChildren(...l);
  $('reg-dia').style.height = `${y(24 * 60)}px`;
}

const y = (min) => (Math.max(min, base) - base) * PX;

// nombre → color, en el orden en que aparecen en el día.
function colores(lista) {
  const m = new Map();
  for (const t of [...lista].sort((a, b) => a.ini - b.ini)) {
    const n = t.bloque.nombre || 'Sin nombre';
    if (t.bloque.v1 || m.has(n)) continue;
    m.set(n, COLORES[m.size] ?? GRIS);
  }
  return (t) => (t.bloque.v1 ? GRIS : m.get(t.bloque.nombre || 'Sin nombre') ?? GRIS);
}

// Tira de 24 h: todo el día de un vistazo.
function pintarTira(lista, color) {
  $('reg-tira').replaceChildren(...lista.map((t) => el('i', {
    style: `left:${(t.ini / 1440) * 100}%;width:${Math.max(0.4, ((t.fin - t.ini) / 1440) * 100)}%;`
      + `background:${color(t)}`,
  })));
}

// Leyenda: color, actividad y su tiempo (y lo planeado, si tenía).
function pintarLeyenda(lista, color, datos) {
  const plan = new Map(datos.actividades.map((a) => [a.id, a.duracion]));
  const colorDe = new Map(lista.map((t) => [t.bloque.nombre || 'Sin nombre', color(t)]));
  $('reg-leyenda').replaceChildren(...porActividad(lista).map((x) => {
    const p = plan.get(x.actividad);
    return el('div', { className: 'reg-ley' },
      el('i', { style: `background:${colorDe.get(x.nombre)}` }),
      el('span', { textContent: x.nombre }),
      el('b', { textContent: duracionTexto(x.min) + (p ? ` de ${p} min` : '') }));
  }));
}

const minAhora = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};

function pintarCalendario(minPorDia, minV1, hoyT) {
  const [anio, m] = mes;
  $('reg-mes-titulo').textContent = `${MESES[m]} ${anio}`;
  const d = aFecha(hoyT);
  $('reg-despues').disabled = anio > d.getFullYear()
    || (anio === d.getFullYear() && m >= d.getMonth());
  const celdas = semanas(anio, m).flat().map((f) => {
    if (!f) return el('span', { className: 'reg-celda vacia' });
    const v2 = minPorDia.get(f) || 0;
    const min = v2 || minV1.get(f) || 0;
    const clases = ['reg-celda'];
    if (!v2 && min) clases.push('v1');
    if (f === sel) clases.push('elegido');
    if (f === hoyT) clases.push('hoy');
    return el('button', {
      type: 'button', className: clases.join(' '), dataset: { fecha: f },
      disabled: f > hoyT, ariaLabel: `${titulo(f)}: ${duracionTexto(min)}`,
    }, el('span', { textContent: String(aFecha(f).getDate()) }),
    el('span', {
      className: 'reg-barra',
      style: `width:${Math.min(100, (min / LLENO) * 100)}%`,
    }));
  });
  $('reg-cal').replaceChildren(...celdas);
}

function pintarResumen(min, hechas, total, conV1) {
  const pct = total ? Math.round((hechas / total) * 100) : 0;
  const v1 = conV1 ? ' (v1, no cuenta)' : '';
  const dia = `${Math.round((min / 1440) * 100)}% del día`;
  $('reg-resumen').replaceChildren(
    el('span', { textContent: `⏱ ${duracionTexto(min)} · ${dia}${v1}` }),
    el('span', { textContent: `✓ ${hechas} de ${total}` }),
    el('span', { className: 'reg-avance' },
      el('span', { style: `width:${pct}%` })));
}

function firma(t) {
  return [t.bloque.id, t.bloque.nombre, t.ini, t.fin, t.col, t.cols,
    t.corre].join('|');
}

function crearTramo(t, color) {
  const alto = Math.max((t.fin - t.ini) * PX, 20);
  const ancho = 100 / t.cols;
  const clases = ['bloque', 'registrado'];
  if (t.corre) clases.push('corriendo');
  if (t.bloque.v1) clases.push('v1');
  if (alto < 40) clases.push('corto');
  // Se arrastra si es entero de este día y ya terminó.
  const entero = t.bloque.fin && !t.bloque.v1
    && t.fin - t.ini === Math.round((t.bloque.fin - t.bloque.inicio) / 60_000);
  if (entero) clases.push('arrastrable');
  const c = color(t);
  return el('div', {
    className: clases.join(' '),
    dataset: {
      bloque: t.bloque.id, nombre: t.bloque.nombre ?? '',
      ini: String(t.ini), fin: String(t.fin),
    },
    style: `top:${y(t.ini)}px;height:${alto - 2}px;`
      + `left:${t.col * ancho}%;width:calc(${ancho}% - 4px);`
      + `background:${c}38;border-left-color:${c}`,
  }, el('span', {
    className: 'b-nombre', textContent: (t.corre ? '● ' : '') + t.bloque.nombre,
  }), el('span', { className: 'b-hora', textContent: horas(t.ini, t.fin) }));
}

// Hecha sin cronómetro: una marca donde se palomeó.
function marca(item, fecha) {
  if (!item.hechaEn) return null;
  const d = new Date(item.hechaEn);
  const min = d.getHours() * 60 + d.getMinutes();
  if (aTexto(d) !== fecha) return null;
  return { nombre: item.nombre, ini: min };
}

function crearMarca(m) {
  return el('div', {
    className: 'reg-marca', style: `top:${y(m.ini)}px`,
    textContent: `✓ ${m.nombre} · ${aHora(m.ini)}`,
  });
}

function pintarAhora(esHoy) {
  const linea = $('reg-ahora');
  linea.hidden = !esHoy;
  if (esHoy) linea.style.top = `${y(minAhora())}px`;
}

function pintarNoHecho(no, esHoy) {
  $('reg-no').hidden = no.length === 0;
  $('reg-no-titulo').textContent = `${esHoy ? 'Pendiente' : 'No se hizo'}`
    + ` (${no.length})`;
  $('reg-lista-no').replaceChildren(...no.map((i) => el('li', {
    className: 'reg-no-fila',
    textContent: (i.hora ? `${i.hora} · ` : '') + i.nombre,
  })));
}
