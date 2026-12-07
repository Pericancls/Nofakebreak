// Pantalla Semana (revisión semanal): la semana en gráficas, lo que
// más se movió y el backlog. Sirve para organizar la siguiente.
import { $ } from '../util/dom.js?v=14';
import { hoy, sumarDias, etiqueta, aFecha } from '../util/fechas.js?v=14';
import * as estado from '../plan/estado.js?v=14';
import { duracionTexto } from '../registro/dia.js?v=14';
import { aHora } from '../horario/proyeccion.js?v=14';
import { revision, lunes, promedio } from './calculo.js?v=14';
import { barrasDia, puntosDia, habitoDia, barrasLista } from './graficas.js?v=14';

const LETRAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun',
  'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

let sel = hoy(); // cualquier día de la semana que se ve

export function prepararSemana() {
  $('sem-antes').addEventListener('click', () => mover(-7));
  $('sem-despues').addEventListener('click', () => mover(7));
  estado.alCambiar(() => { if (!$('semana').hidden) pintar(); });
}

export function abrirSemana() {
  sel = hoy();
  pintar();
}

function mover(n) {
  sel = sumarDias(sel, n);
  pintar();
}

const corto = (f) => {
  const d = aFecha(f);
  return `${d.getDate()} ${MESES[d.getMonth()]}`;
};
const hora = (min) => aHora(((Math.round(min) % 1440) + 1440) % 1440);

function pintar() {
  const hoyT = hoy();
  const r = revision(sel, estado.leer(), hoyT, Date.now());
  const l = lunes(sel);
  $('sem-titulo').textContent = `${corto(l)} – ${corto(sumarDias(l, 6))}`;
  $('sem-despues').disabled = lunes(hoyT) <= l;
  const dia = (d, i, valor, texto) => ({
    etiqueta: LETRAS[i], valor, texto: `${etiqueta(d.fecha, hoyT)}: ${texto}`,
  });

  const pct = r.dias.map((d) => (d.planeadas ? Math.round((d.hechas / d.planeadas) * 100) : null));
  const promPct = promedio(pct);
  const min = r.dias.map((d) => d.registrado);
  const promMin = promedio(min.filter((m) => m));
  const sueno = r.dias.map((d) => d.dormir);
  const promSueno = promedio(sueno);

  const graficas = [
    barrasDia('Hecho vs planeado', {
      dias: r.dias.map((d, i) => dia(d, i, pct[i], d.planeadas === null ? '—'
        : `${d.hechas} de ${d.planeadas}${d.planeadas ? ` (${pct[i]}%)` : ''}`)),
      max: 100, prom: promPct, promTexto: promPct === null ? '' : `${Math.round(promPct)}%`,
    }),
    barrasDia('Tiempo registrado (5:00–23:00)', {
      dias: r.dias.map((d, i) => dia(d, i, min[i],
        min[i] === null ? '—' : duracionTexto(min[i]))),
      max: Math.max(8 * 60, ...min.filter(Boolean)),
      prom: promMin, promTexto: promMin === null ? '' : duracionTexto(Math.round(promMin)),
    }),
    puntosDia('Hora de dormir (fin de lo último)', {
      dias: r.dias.map((d, i) => dia(d, i, sueno[i],
        sueno[i] === null ? '—' : hora(sueno[i]))),
      desde: 20 * 60, hasta: 27 * 60, prom: promSueno,
      promTexto: promSueno === null ? '' : hora(promSueno),
      ejes: [[21 * 60, '21:00'], [23 * 60, '23:00'], [25 * 60, '1:00']],
    }),
    habitoDia('Ejercicio', r.dias.map((d, i) => dia(d, i, d.ejercicio,
      d.ejercicio === null ? '—' : d.ejercicio ? 'sí' : 'no'))),
    barrasLista('Lo que más se movió', r.movidas.map((m) => ({
      nombre: m.nombre, valor: m.movidas, marca: m.desglosar,
      valorTexto: `${m.movidas}×`,
      texto: m.desglosar ? `${m.nombre}: ${m.movidas} veces · desglósala en pasos`
        : `${m.nombre}: ${m.movidas} veces`,
    })), { vacio: 'Nada se ha movido. 👌', prom: promedio(r.movidas.map((m) => m.movidas)) }),
    barrasLista('Pasos: % terminadas', [
      { nombre: `Con pasos (${r.pasos.con.n})`, valor: r.pasos.con.terminadas,
        valorTexto: `${r.pasos.con.terminadas}%`, texto: '' },
      { nombre: `Sin pasos (${r.pasos.sin.n})`, valor: r.pasos.sin.terminadas,
        valorTexto: `${r.pasos.sin.terminadas}%`, texto: '' },
    ]),
    barrasLista('Pasos: veces movida (promedio)', [
      { nombre: 'Con pasos', valor: r.pasos.con.movidas,
        valorTexto: String(r.pasos.con.movidas), texto: '' },
      { nombre: 'Sin pasos', valor: r.pasos.sin.movidas,
        valorTexto: String(r.pasos.sin.movidas), texto: '' },
    ]),
    barrasLista('Backlog por categoría', r.backlog.map((b) => ({
      nombre: b.categoria, valor: b.n, texto: `${b.categoria}: ${b.n}`,
    })), { vacio: 'Backlog vacío.', prom: promedio(r.backlog.map((b) => b.n)) }),
  ];
  $('sem-graficas').replaceChildren(...graficas);
}
