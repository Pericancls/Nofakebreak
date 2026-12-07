// Gráficas chiquitas en SVG/HTML (sin librerías). Una sola serie por
// gráfica, en el verde de la app, con la línea del promedio punteada.
// Tocar una barra muestra su dato abajo (en iPhone no hay "hover").
import { el } from '../util/dom.js?v=14';

const NS = 'http://www.w3.org/2000/svg';
const ANCHO = 340;
const ALTO = 120;
const ABAJO = 18; // espacio para L M M J V S D
const DERECHA = 44; // espacio para el texto del promedio

function svg(tag, attrs = {}, ...hijos) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.append(...hijos);
  return n;
}

// Contenedor: título, la gráfica y la línea donde sale el dato tocado.
function tarjeta(titulo, grafica, inicial = '') {
  const dato = el('p', { className: 'med-dato', textContent: inicial });
  const t = el('section', { className: 'med-tarjeta' },
    el('h3', { textContent: titulo }), grafica, dato);
  t.addEventListener('click', (ev) => {
    const m = ev.target.closest('[data-texto]');
    if (m) dato.textContent = m.dataset.texto;
  });
  return t;
}

// Barras por día. dias: [{ etiqueta, valor (null = sin dato), texto }].
// max: tope del eje. prom: valor del promedio (o null).
export function barrasDia(titulo, { dias, max, prom, promTexto }) {
  const area = ANCHO - DERECHA;
  const paso = area / dias.length;
  const ancho = Math.min(28, paso - 8);
  const y = (v) => ALTO - ABAJO - (Math.min(v, max) / max) * (ALTO - ABAJO - 8);
  const g = svg('svg', {
    viewBox: `0 0 ${ANCHO} ${ALTO}`, class: 'med-svg', role: 'img',
    'aria-label': titulo,
  });
  g.append(svg('line', {
    x1: 0, x2: area, y1: y(0), y2: y(0), class: 'med-base',
  }));
  dias.forEach((d, i) => {
    const x = i * paso + (paso - ancho) / 2;
    if (d.valor !== null && d.valor > 0) {
      const alto = Math.max(2, y(0) - y(d.valor));
      g.append(svg('path', {
        d: barra(x, y(0), ancho, alto), class: 'med-barra',
      }));
    }
    // Zona para tocar: toda la columna.
    g.append(svg('rect', {
      x: i * paso, y: 0, width: paso, height: ALTO, class: 'med-toque',
      'data-texto': d.texto,
    }, svg('title', {}, d.texto)));
    g.append(svg('text', {
      x: i * paso + paso / 2, y: ALTO - 4, class: 'med-eje',
      'text-anchor': 'middle',
    }, d.etiqueta));
  });
  if (prom !== null && prom !== undefined) {
    g.append(svg('line', {
      x1: 0, x2: area, y1: y(prom), y2: y(prom), class: 'med-prom',
    }), svg('text', {
      x: area + 4, y: y(prom) + 4, class: 'med-eje',
    }, promTexto));
  }
  return tarjeta(titulo, g, 'Toca un día para ver su dato.');
}

// Barra con la punta de arriba redondeada (4 px) y pegada a la base.
function barra(x, base, ancho, alto) {
  const r = Math.min(4, alto, ancho / 2);
  const top = base - alto;
  return `M${x},${base} V${top + r} Q${x},${top} ${x + r},${top}`
    + ` H${x + ancho - r} Q${x + ancho},${top} ${x + ancho},${top + r}`
    + ` V${base} Z`;
}

// Puntos por día (hora de dormir). valor en min desde las 0:00.
export function puntosDia(titulo, { dias, desde, hasta, prom, promTexto, ejes }) {
  const area = ANCHO - DERECHA;
  const paso = area / dias.length;
  const y = (v) => 8 + ((Math.min(Math.max(v, desde), hasta) - desde)
    / (hasta - desde)) * (ALTO - ABAJO - 16);
  const g = svg('svg', {
    viewBox: `0 0 ${ANCHO} ${ALTO}`, class: 'med-svg', role: 'img',
    'aria-label': titulo,
  });
  for (const [v, texto] of ejes) {
    g.append(svg('line', { x1: 0, x2: area, y1: y(v), y2: y(v), class: 'med-rejilla' }),
      svg('text', { x: area + 4, y: y(v) + 4, class: 'med-eje' }, texto));
  }
  if (prom !== null && prom !== undefined) {
    g.append(svg('line', {
      x1: 0, x2: area, y1: y(prom), y2: y(prom), class: 'med-prom',
    }));
  }
  dias.forEach((d, i) => {
    const cx = i * paso + paso / 2;
    if (d.valor !== null) {
      g.append(svg('circle', { cx, cy: y(d.valor), r: 5, class: 'med-punto' }));
    }
    g.append(svg('rect', {
      x: i * paso, y: 0, width: paso, height: ALTO, class: 'med-toque',
      'data-texto': d.texto,
    }, svg('title', {}, d.texto)), svg('text', {
      x: cx, y: ALTO - 4, class: 'med-eje', 'text-anchor': 'middle',
    }, d.etiqueta));
  });
  const inicial = prom !== null && prom !== undefined
    ? `Promedio: ${promTexto}` : 'Sin datos todavía.';
  return tarjeta(titulo, g, inicial);
}

// ✓ por día (hábito sí/no).
export function habitoDia(titulo, dias) {
  const fila = el('div', { className: 'med-habito' }, ...dias.map((d) =>
    el('span', {
      className: 'med-dia' + (d.valor ? ' si' : d.valor === null ? ' nada' : ''),
      dataset: { texto: d.texto },
    }, el('span', { textContent: d.valor ? '✓' : '·' }),
    el('small', { textContent: d.etiqueta }))));
  const n = dias.filter((d) => d.valor).length;
  return tarjeta(titulo, fila, `${n} de ${dias.filter((d) => d.valor !== null).length} días`);
}

// Barras horizontales: [{ nombre, valor, texto, marca }].
export function barrasLista(titulo, filas, { vacio = 'Nada todavía.', prom } = {}) {
  if (!filas.length) return tarjeta(titulo, el('p', { className: 'tenue', textContent: vacio }));
  const max = Math.max(...filas.map((f) => f.valor), prom ?? 0) || 1;
  const lista = el('div', { className: 'med-lista' }, ...filas.map((f) =>
    el('div', { className: 'med-fila', dataset: { texto: f.texto } },
      el('span', { className: 'med-nombre', textContent: f.nombre }),
      el('span', { className: 'med-pista' },
        el('span', {
          className: 'med-relleno' + (f.marca ? ' marca' : ''),
          style: `width:${(f.valor / max) * 100}%`,
        }),
        prom ? el('span', {
          className: 'med-prom-v', style: `left:${(prom / max) * 100}%`,
        }) : ''),
      el('span', { className: 'med-valor', textContent: f.valorTexto ?? String(f.valor) }))));
  return tarjeta(titulo, lista, '');
}
