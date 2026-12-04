// Pantalla Registro: calendario del mes y la línea de 24 h de un día
// con lo que sí se hizo (bloques del cronómetro). Abajo, lo planeado
// que no se hizo. Tocar un bloque abre su editor (hora de inicio/fin).
import { $, el } from '../util/dom.js?v=5';
import { hoy, aFecha, aTexto, etiqueta, titulo } from '../util/fechas.js?v=5';
import * as estado from '../plan/estado.js?v=5';
import { delDia } from '../plan/listas.js?v=5';
import { aHora } from '../horario/proyeccion.js?v=5';
import {
  tramos, minutos, porDia, semanas, duracionTexto, bloquesV1,
} from './dia.js?v=5';
import { prepararEditorBloque, abrirEditorBloque } from './editor.js?v=5';

const PX = 1; // px por minuto
const LLENO = 10 * 60; // min: barrita del calendario llena
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

let sel = hoy();
let mes = null; // [anio, mes]
let llave = '';
let porId = new Map(); // id de bloque → bloque
let enfocar = true;

const visible = () => !$('registro').hidden;

export function prepararRegistro() {
  const horas = [];
  for (let m = 0; m < 24 * 60; m += 60) {
    horas.push(el('div', {
      className: 'hora', textContent: aHora(m), style: `top:${m * PX}px`,
    }));
  }
  $('reg-horas').replaceChildren(...horas);
  $('reg-dia').style.height = `${24 * 60 * PX}px`;
  $('reg-cal').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-fecha]');
    if (!b || b.disabled) return;
    sel = b.dataset.fecha;
    enfocar = true;
    pintar();
  });
  $('reg-antes').addEventListener('click', () => moverMes(-1));
  $('reg-despues').addEventListener('click', () => moverMes(1));
  $('reg-bloques').addEventListener('click', (ev) => {
    const d = ev.target.closest('.bloque[data-bloque]');
    const b = d && porId.get(d.dataset.bloque);
    if (b) abrirEditorBloque(b);
  });
  prepararEditorBloque();
  estado.alCambiar(() => { if (visible()) pintar(); });
  setInterval(() => { if (visible() && sel === hoy()) pintar(); }, 30_000);
}

// Al entrar a la pantalla.
export function abrirRegistro() {
  if (sel > hoy()) sel = hoy();
  const d = aFecha(sel);
  mes = [d.getFullYear(), d.getMonth()];
  llave = '';
  enfocar = true;
  pintar();
}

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

  const conBloque = new Set(lista.map((t) => t.bloque.actividad));
  const marcas = hechas.filter((i) => !conBloque.has(i.id))
    .map((i) => marca(i, sel)).filter(Boolean);
  const nueva = JSON.stringify([sel, lista.map(firma), marcas]);
  if (nueva !== llave) {
    llave = nueva;
    $('reg-bloques').replaceChildren(
      ...lista.map(crearTramo), ...marcas.map(crearMarca));
  }
  pintarAhora(sel === hoyT);
  pintarNoHecho(no, sel === hoyT);
  if (enfocar) {
    enfocar = false;
    const primero = Math.min(...lista.map((t) => t.ini),
      ...marcas.map((m) => m.ini), sel === hoyT ? minAhora() : 8 * 60);
    $('reg-caja').scrollTop = Math.max(0, (primero - 30) * PX);
  }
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
  $('reg-resumen').replaceChildren(
    el('span', { textContent: `⏱ ${duracionTexto(min)}${v1}` }),
    el('span', { textContent: `✓ ${hechas} de ${total}` }),
    el('span', { className: 'reg-avance' },
      el('span', { style: `width:${pct}%` })));
}

function firma(t) {
  return [t.bloque.id, t.bloque.nombre, t.ini, t.fin, t.col, t.cols,
    t.corre].join('|');
}

function crearTramo(t) {
  const alto = Math.max((t.fin - t.ini) * PX, 20);
  const ancho = 100 / t.cols;
  const clases = ['bloque', 'registrado'];
  if (t.corre) clases.push('corriendo');
  if (t.bloque.v1) clases.push('v1');
  if (alto < 40) clases.push('corto');
  return el('div', {
    className: clases.join(' '),
    dataset: { bloque: t.bloque.id, nombre: t.bloque.nombre ?? '' },
    style: `top:${t.ini * PX}px;height:${alto - 2}px;`
      + `left:${t.col * ancho}%;width:calc(${ancho}% - 4px)`,
  }, el('span', {
    className: 'b-nombre', textContent: (t.corre ? '● ' : '') + t.bloque.nombre,
  }), el('span', {
    className: 'b-hora',
    textContent: `${aHora(t.ini)}–${aHora(t.fin)} · ${duracionTexto(t.fin - t.ini)}`,
  }));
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
    className: 'reg-marca', style: `top:${m.ini * PX}px`,
    textContent: `✓ ${m.nombre} · ${aHora(m.ini)}`,
  });
}

function pintarAhora(esHoy) {
  const linea = $('reg-ahora');
  linea.hidden = !esHoy;
  if (esHoy) linea.style.top = `${minAhora() * PX}px`;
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
