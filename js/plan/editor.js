// Editor de una actividad (hoja que sube desde abajo).
// Los cambios se guardan solo al tocar "Guardar".
import { $, el } from '../util/dom.js?v=32';
import { sumarDias } from '../util/fechas.js?v=32';
import { toast } from '../ui/toast.js?v=32';
import { reglaDesde } from './reglas.js?v=32';
import { conCandado } from '../horario/proyeccion.js?v=32';
import { guardarEdicion, borrarItem, borrarSerie } from './acciones.js?v=32';
import { agregarAlCalendario } from '../calendario/abrir.js?v=32';
import {
  pintarChips, elegidaEn, activarChips, parpadear,
} from './chips-cat.js?v=32';

let item = null; // lo que se está editando
let alCrear = null; // si es nueva: recibe lo que se llenó
let fecha = null; // fecha elegida: 'AAAA-MM-DD' o null (backlog)
let hoyT = '';

export function prepararEditor() {
  $('ed-form').addEventListener('submit', guardar);
  $('ed-cancelar').addEventListener('click', cerrar);
  $('ed-fechas').addEventListener('click', alElegirFecha);
  $('ed-fecha').addEventListener('change', (ev) => {
    if (ev.target.value) ponerFecha(ev.target.value);
  });
  $('ed-repetir').addEventListener('change', (ev) => {
    ponerRegla(reglaDesde(ev.target.value, fecha || hoyT));
  });
  $('ed-semana').addEventListener('click', alternarDia);
  $('ed-agregar-paso').addEventListener('click', () => agregarPaso('', true));
  $('ed-pasos').addEventListener('click', quitarPaso);
  $('ed-pasos').addEventListener('keydown', enterEnPaso);
  $('ed-borrar').addEventListener('click', () => borrar(borrarItem));
  $('ed-borrar-serie').addEventListener('click', () => borrar(borrarSerie));
  // 🚗 siempre lleva 🔒.
  $('ed-traslado').addEventListener('change', (ev) => {
    if (ev.target.checked) $('ed-candado').checked = true;
  });
  $('ed-calendario').addEventListener('click', alCalendario);
  // Categoría: una casilla; "+ Nueva" la deja escribir.
  activarChips($('ed-categorias'), () => nuevaCat(false));
  $('ed-cat-nueva').addEventListener('click', () => {
    nuevaCat($('ed-cat-nueva').ariaPressed !== 'true');
  });
  $('editor').addEventListener('close', () => { item = null; });
}

// 📅 con lo que está en el editor (aunque no se haya guardado).
function alCalendario() {
  if (!item) return;
  const c = leerCambios();
  const regla = c.regla || null;
  const listo = agregarAlCalendario({
    ...item, ...c, regla, rec: regla ? (item.rec || item.id) : null,
  });
  if (!listo) toast('Ponle fecha y hora primero.');
}

// categorias: las que ya existen (casillas); colores: nombre → color.
// crearla(cambios): es nueva y aún no existe; se crea hasta "Guardar".
export function abrirEditor(it, hoyActual, categorias = [],
  colores = new Map(), crearla = null) {
  item = it;
  alCrear = crearla;
  hoyT = hoyActual;
  $('ed-nombre').value = it.nombre ?? '';
  const cat = it.categoria?.trim() || null;
  const nombres = cat && !categorias.includes(cat)
    ? [...categorias, cat] : categorias;
  pintarChips($('ed-categorias'), nombres, colores, cat);
  nuevaCat(false);
  $('ed-candado').checked = conCandado(it);
  $('ed-traslado').checked = !!it.traslado;
  $('ed-rapida').checked = !!it.rapida;
  $('ed-hecha').checked = !!it.hecha;
  $('ed-hora').value = it.hora ?? '';
  $('ed-duracion').value = it.duracion ?? '';
  ponerFecha(it.fecha ?? null);
  ponerRegla(it.rec ? it.regla : null);
  $('ed-pasos').replaceChildren();
  (it.pasos || []).forEach((p) => agregarPaso(p));
  $('ed-nota-rec').hidden = !it.rec;
  $('ed-borrar-serie').hidden = !it.rec;
  $('ed-borrar').hidden = !!crearla;
  $('ed-calendario').hidden = !!crearla;
  $('ed-borrar').textContent = it.rec ? 'Borrar solo esta' : 'Borrar';
  $('ed-movidas').textContent = textoMovidas(it.movidas || 0);
  $('editor').showModal();
}

function textoMovidas(n) {
  if (!n) return '';
  const veces = `Se ha movido ${n} ${n === 1 ? 'vez' : 'veces'}`;
  return n >= 3 ? `${veces}. ¿La desglosas en pasos?` : `${veces}.`;
}

const cerrar = () => $('editor').close();

// "+ Nueva": apaga las casillas y deja escribir una categoría.
function nuevaCat(prender) {
  const txt = $('ed-categoria');
  $('ed-cat-nueva').ariaPressed = String(prender);
  txt.hidden = !prender;
  txt.value = '';
  if (!prender) return;
  for (const b of $('ed-categorias').querySelectorAll('.chip-cat')) {
    b.ariaPressed = 'false';
  }
  txt.focus();
}

const categoriaElegida = () => (!$('ed-categoria').hidden
  ? $('ed-categoria').value.trim() : elegidaEn($('ed-categorias'))) || null;

// --- Fecha ---
function alElegirFecha(ev) {
  const b = ev.target.closest('[data-fecha]');
  if (!b) return;
  const f = { hoy: hoyT, manana: sumarDias(hoyT, 1), backlog: null };
  ponerFecha(f[b.dataset.fecha]);
}

function ponerFecha(f) {
  fecha = f;
  const elegido = f === hoyT ? 'hoy'
    : f === sumarDias(hoyT, 1) ? 'manana' : f ? '' : 'backlog';
  for (const b of $('ed-fechas').querySelectorAll('[data-fecha]')) {
    b.ariaPressed = String(b.dataset.fecha === elegido);
  }
  $('ed-fecha').value = f ?? '';
}

// --- Repetir ---
function ponerRegla(regla) {
  $('ed-repetir').value = regla?.tipo ?? '';
  $('ed-semana').hidden = regla?.tipo !== 'semana';
  $('ed-mes').hidden = regla?.tipo !== 'mes';
  $('ed-nesimo').hidden = regla?.tipo !== 'nesimo';
  const dias = regla?.tipo === 'semana' ? regla.dias : [];
  for (const b of $('ed-semana').querySelectorAll('[data-dia]')) {
    b.ariaPressed = String(dias.includes(Number(b.dataset.dia)));
  }
  if (regla?.tipo === 'mes') $('ed-dia-mes').value = regla.dia;
  if (regla?.tipo === 'nesimo') {
    $('ed-n').value = regla.n;
    $('ed-dia-n').value = regla.dia;
  }
}

function alternarDia(ev) {
  const b = ev.target.closest('[data-dia]');
  if (b) b.ariaPressed = String(b.ariaPressed !== 'true');
}

// Regresa la regla, null (no se repite) o undefined (falta algo).
function leerRegla() {
  const tipo = $('ed-repetir').value;
  if (tipo === 'semana') {
    const dias = [...$('ed-semana').querySelectorAll('[aria-pressed="true"]')]
      .map((b) => Number(b.dataset.dia));
    return dias.length ? { tipo, dias } : undefined;
  }
  if (tipo === 'mes') {
    const dia = Number($('ed-dia-mes').value);
    return dia >= 1 && dia <= 31 ? { tipo, dia } : undefined;
  }
  if (tipo === 'nesimo') {
    return { tipo, n: Number($('ed-n').value), dia: Number($('ed-dia-n').value) };
  }
  return null;
}

// --- Pasos ---
function agregarPaso(texto, enfocar = false) {
  const input = el('input', {
    className: 'ed-paso', value: texto, placeholder: 'Paso',
    enterKeyHint: 'next', ariaLabel: 'Paso',
  });
  const li = el('li', {}, input, el('button', {
    type: 'button', className: 'quitar', textContent: '✕',
    ariaLabel: 'Quitar paso',
  }));
  $('ed-pasos').append(li);
  if (enfocar) input.focus();
}

function quitarPaso(ev) {
  if (ev.target.matches('.quitar')) ev.target.closest('li').remove();
}

function enterEnPaso(ev) {
  if (ev.key !== 'Enter' || !ev.target.matches('.ed-paso')) return;
  ev.preventDefault();
  agregarPaso('', true);
}

// --- Guardar / borrar ---
function leerCambios() {
  const pasos = [...$('ed-pasos').querySelectorAll('.ed-paso')]
    .map((i) => i.value.trim()).filter(Boolean);
  const duracion = parseInt($('ed-duracion').value, 10);
  const nombre = $('ed-nombre').value.trim();
  const traslado = $('ed-traslado').checked;
  // 🔒 se guarda solo si no es lo de siempre (null = automático).
  const candado = $('ed-candado').checked;
  const auto = conCandado({ nombre, traslado });
  return {
    nombre,
    categoria: categoriaElegida(),
    candado: candado === auto ? null : candado,
    traslado,
    rapida: $('ed-rapida').checked,
    hecha: $('ed-hecha').checked,
    hora: $('ed-hora').value || null,
    duracion: duracion > 0 ? duracion : null,
    pasos,
    fecha,
    regla: leerRegla(),
  };
}

function guardar(ev) {
  ev.preventDefault();
  if (!item) return;
  const c = leerCambios();
  if (!c.nombre) return;
  if (c.regla === undefined) {
    toast('Elige cuándo se repite.');
    return;
  }
  if (alCrear) {
    // Igual que en "Agregar": sin categoría no se agrega.
    if (!c.categoria) {
      const caja = $('ed-categorias').parentElement;
      caja.scrollIntoView({ block: 'center' });
      parpadear(caja);
      toast('Elige una categoría (o Otros).');
      return;
    }
    alCrear(c);
  } else {
    guardarEdicion(item, c, hoyT);
  }
  cerrar();
}

function borrar(fn) {
  if (!item) return;
  const deshacer = fn(item);
  cerrar();
  toast('Borrada', { accion: 'Deshacer', alAccion: deshacer });
}
