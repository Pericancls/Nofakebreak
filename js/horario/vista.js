// Pantalla del horario: bloques sobre una línea de 6:00 a 24:00,
// con la hora actual que avanza sola y se mantiene a la vista. Si algo
// se pasa de medianoche, sigue en la madrugada con otro fondo.
import { $, el } from '../util/dom.js?v=32';
import {
  proyectar, aHora, reloj, INICIO, FIN, MADRUGADA,
} from './proyeccion.js?v=32';
import { palomita } from '../plan/fila.js?v=32';
import { prepararAlto, ajustarAlto } from './alto.js?v=32';
import {
  activarArrastrar, arrastrando, recienArrastrado,
} from '../ui/arrastrar.js?v=32';

export const PX = 1.2; // px por minuto (72 px por hora)
const QUIETO = 60_000; // si David movió el horario, no se recorre solo
const CORTO = 46; // px: bloque de una sola línea (≤ 35 min)

let items = new Map(); // id → actividad
let color = new Map(); // categoría → color (js/plan/categorias.js)
let llave = ''; // para no redibujar si nada cambió
let hoyAqui = false; // el horario que se ve es el de hoy
let tocado = 0; // última vez que David movió el horario
let hasta = FIN; // dónde acaba lo que se ve (más si se pasa)

const minAhora = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};
const y = (min) => (Math.min(Math.max(min, INICIO), hasta) - INICIO) * PX;

// alPalomear(item), alAbrir(item), alMoverHecha(item, deltaMin) → false
// si no se pudo: los pone la pantalla Planear.
export function prepararHorario({ alPalomear, alAbrir, alMoverHecha }) {
  prepararAlto();
  pintarHoras(FIN);
  $('horario-bloques').addEventListener('click', (ev) => {
    const b = ev.target.closest('.bloque');
    const item = b && items.get(b.dataset.id);
    if (!item || recienArrastrado()) return;
    if (ev.target.matches('.palomita')) alPalomear(item);
    else alAbrir(item);
  });
  // Lo ya hecho (sin hora) se arrastra para acomodar cuándo fue.
  activarArrastrar($('horario-bloques'), {
    selector: '.bloque.arrastrable', px: PX, paso: 5,
    alMover: (b, d) => {
      b.querySelector('.b-hora').textContent =
        `${aHora(+b.dataset.ini + d)}–${aHora(+b.dataset.fin + d)}`;
    },
    alSoltar: (b, d) => alMoverHecha(items.get(b.dataset.id), d),
  });
  const caja = $('horario-caja');
  for (const tipo of ['pointerdown', 'wheel', 'touchstart']) {
    caja.addEventListener(tipo, () => { tocado = Date.now(); },
      { passive: true });
  }
  setInterval(tic, 30_000);
}

// Las horas de 6:00 a `fin`; lo de después de medianoche, en otro tono.
function pintarHoras(fin) {
  hasta = fin;
  $('horario-dia').style.height = `${(fin - INICIO) * PX}px`;
  const horas = [];
  for (let m = INICIO; m < fin; m += 60) {
    horas.push(el('div', {
      className: 'hora' + (m >= FIN ? ' madrugada' : ''),
      textContent: aHora(m % FIN), style: `top:${y(m)}px`,
    }));
  }
  if (fin > FIN) {
    horas.push(el('div', {
      className: 'zona-madrugada', textContent: 'Ya es mañana',
      style: `top:${y(FIN)}px;height:${(fin - FIN) * PX}px`,
    }));
  }
  $('horario-horas').replaceChildren(...horas);
}

// Dibuja el horario de `fecha` con sus actividades.
// colores: Map categoría → color (cada bloque toma el de la suya).
export function pintarHorario(lista, { fecha, hoyT, colores = new Map() }) {
  color = colores;
  hoyAqui = fecha === hoyT;
  const ahora = hoyAqui ? minAhora() : null;
  const { bloques, fuera } = proyectar(lista, { fecha, ahora });
  items = new Map(lista.map((i) => [i.id, i]));
  const nueva = JSON.stringify([fecha, bloques.map(firma),
    fuera.map((i) => i.id)]);
  if (nueva !== llave && !arrastrando()) {
    llave = nueva;
    // ¿Se pasa de medianoche? El horario sigue hasta esa hora.
    const ultimo = Math.max(0, ...bloques.map((b) => b.fin));
    const fin = ultimo > FIN
      ? Math.min(MADRUGADA, Math.ceil(ultimo / 60) * 60) : FIN;
    if (fin !== hasta) pintarHoras(fin);
    $('horario-bloques').replaceChildren(...bloques.map(crearBloque));
    pintarFuera(fuera);
  }
  ajustarAlto();
  ponerLinea();
}

// Al abrir el horario: lleva la hora actual a la vista.
export function enfocarAhora() {
  tocado = 0;
  ponerLinea();
  if (!hoyAqui) $('horario-caja').scrollTop = 0;
}

const categoria = (i) => i.categoria?.trim() || '';

function firma(b) {
  const i = b.item;
  return [i.id, i.nombre, i.hecha, b.tipo, b.ini, b.fin, b.col, b.cols,
    b.candado, b.choque, categoria(i), color.get(categoria(i))].join('|');
}

function crearBloque(b) {
  const alto = Math.max((b.fin - b.ini) * PX, 22);
  const ancho = 100 / b.cols;
  const clases = ['bloque', b.tipo];
  if (b.item.hecha && b.tipo !== 'traslado') clases.push('hecha');
  if (b.candado) clases.push('candado');
  if (b.choque) clases.push('choque');
  if (b.fin > FIN) clases.push('pasada'); // se pasa de medianoche
  if (b.tipo === 'hecha') clases.push('arrastrable');
  if (alto < CORTO) clases.push('corto');
  const div = el('div', {
    className: clases.join(' '),
    dataset: {
      id: b.item.id, nombre: b.item.nombre ?? '', tipo: b.tipo,
      ini: String(b.ini), fin: String(b.fin),
    },
    style: `top:${y(b.ini)}px;height:${alto - 2}px;`
      + `left:${b.col * ancho}%;width:calc(${ancho}% - 4px)`,
  });
  if (b.tipo === 'traslado') {
    div.append(el('span', { className: 'b-nombre', textContent: '🚗 Traslado' }));
  } else {
    div.append(palomita(b.item), el('span', {
      className: 'b-nombre',
      textContent: (b.choque ? '⚠ ' : b.candado ? '🔒 ' : '') + b.item.nombre,
    }));
    // Su categoría hasta la derecha y el bloque de su color.
    const cat = categoria(b.item);
    if (cat) div.append(el('span', { className: 'b-cat', textContent: cat }));
    const c = color.get(cat);
    if (c) {
      div.classList.add('con-cat');
      div.style.setProperty('--cat', c);
    }
  }
  div.append(el('span', {
    className: 'b-hora', textContent: `${reloj(b.ini)}–${reloj(b.fin)}`,
  }));
  return div;
}

function pintarFuera(fuera) {
  $('horario-fuera').hidden = fuera.length === 0;
  $('horario-fuera').textContent = fuera.length
    ? `No caben ni en la madrugada: ${fuera.map((i) => i.nombre).join(', ')}`
    : '';
}

// Solo mueve la línea (no redibuja los bloques).
function ponerLinea() {
  const linea = $('horario-ahora');
  const m = minAhora();
  const visible = hoyAqui && m >= INICIO && m < FIN;
  linea.hidden = !visible;
  if (!visible) return;
  linea.style.top = `${y(m)}px`;
  const caja = $('horario-caja');
  if (caja.offsetParent && Date.now() - tocado > QUIETO) {
    caja.scrollTop = Math.max(0, y(m) - caja.clientHeight / 3);
  }
}

// Cada 30 s: la línea avanza; si cambió el minuto, Planear vuelve a
// acomodar (lo sin hora empieza en "ahora").
let alTic = null;
export const alAvanzar = (fn) => { alTic = fn; };

function tic() {
  if (arrastrando() || !hoyAqui || !$('horario-caja').offsetParent) return;
  if (alTic) alTic();
  else ponerLinea();
}
