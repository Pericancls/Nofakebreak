// Pantalla del horario: bloques sobre una línea de 6:00 a 24:00,
// con la hora actual que avanza sola y se mantiene a la vista.
import { $, el } from '../util/dom.js?v=18';
import { proyectar, aHora, INICIO, FIN } from './proyeccion.js?v=18';
import { palomita } from '../plan/fila.js?v=18';
import { prepararAlto, ajustarAlto } from './alto.js?v=18';
import {
  activarArrastrar, arrastrando, recienArrastrado,
} from '../ui/arrastrar.js?v=18';

export const PX = 1.2; // px por minuto (72 px por hora)
const QUIETO = 60_000; // si David movió el horario, no se recorre solo
const CORTO = 46; // px: bloque de una sola línea (≤ 35 min)

let items = new Map(); // id → actividad
let color = new Map(); // categoría → color (js/plan/categorias.js)
let llave = ''; // para no redibujar si nada cambió
let hoyAqui = false; // el horario que se ve es el de hoy
let tocado = 0; // última vez que David movió el horario

const minAhora = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};
const y = (min) => (Math.min(Math.max(min, INICIO), FIN) - INICIO) * PX;

// alPalomear(item), alAbrir(item), alMoverHecha(item, deltaMin) → false
// si no se pudo: los pone la pantalla Planear.
export function prepararHorario({ alPalomear, alAbrir, alMoverHecha }) {
  const dia = $('horario-dia');
  dia.style.height = `${(FIN - INICIO) * PX}px`;
  prepararAlto();
  const horas = [];
  for (let m = INICIO; m < FIN; m += 60) {
    horas.push(el('div', {
      className: 'hora', textContent: aHora(m), style: `top:${y(m)}px`,
    }));
  }
  $('horario-horas').replaceChildren(...horas);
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
    className: 'b-hora', textContent: `${aHora(b.ini)}–${aHora(b.fin)}`,
  }));
  return div;
}

function pintarFuera(fuera) {
  $('horario-fuera').hidden = fuera.length === 0;
  $('horario-fuera').textContent = fuera.length
    ? `No caben hoy: ${fuera.map((i) => i.nombre).join(', ')}` : '';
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
