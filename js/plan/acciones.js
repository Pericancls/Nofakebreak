// Lo que cambia datos del plan. Todo pasa por nucleo/datos.js.
// Cada función que se puede deshacer regresa la función para deshacer.
import { guardar, nuevoId, sumar, quitar } from '../nucleo/datos.js?v=33';
import { hoy, sumarDias } from '../util/fechas.js?v=33';
import { CAMPOS_PLANTILLA, usadasEnOrden } from './listas.js?v=33';
import { nuevas } from './categorias.js?v=33';

const COL = 'actividades';
const REC = 'recurrentes';

// extra: más campos (p. ej. duracion de un botón rápido).
export function crear({ nombre, rapida = false, fecha = null, ...extra }) {
  const id = nuevoId();
  const ahora = Date.now();
  guardar(COL, id, {
    nombre, rapida, fecha, hecha: false, movidas: 0, pasos: [],
    creado: ahora, orden: ahora, ...extra,
  });
  return id;
}

// Que exista su documento (un día virtual de 🔁 aún no lo tiene).
export function asegurar(item) {
  if (item.virtual) guardarPropio(item, {});
  return item.id;
}

// Guarda campos de esta actividad; si era un día virtual de una
// repetición, primero la crea con su id fijo (así dos dispositivos
// que la tocan sin internet escriben el mismo documento).
function guardarPropio(item, campos) {
  if (!item.virtual) {
    guardar(COL, item.id, campos);
    return;
  }
  guardar(COL, item.id, {
    rec: item.rec, instancia: item.instancia, fecha: item.fecha,
    hecha: false, movidas: 0, creado: Date.now(), orden: item.orden,
    ...campos,
  });
}

// Cambio de fecha (o a backlog = null). Cuenta como "movida".
function cambioDeFecha(item, fecha) {
  return { fecha, movidas: item.virtual ? 1 : sumar(1) };
}

// Deslizar a la derecha: del backlog → hoy; si no, mañana
// (o un día después si ya es futura).
export function destinoDerecha(item, hoyT = hoy()) {
  if (!item.fecha) return hoyT;
  const base = item.fecha && item.fecha > hoyT ? item.fecha : hoyT;
  return sumarDias(base, 1);
}

export function mover(item, fecha) {
  const antes = item.fecha ?? null;
  if (antes === fecha) return null;
  guardarPropio(item, cambioDeFecha(item, fecha));
  return () => guardar(COL, item.id, { fecha: antes, movidas: sumar(-1) });
}

// Soltar en el horario: ese día a esa hora ('HH:MM'). En una 🔁 la
// hora es de todas (igual que en el editor). Regresa deshacer.
export function ponerHora(item, fecha, hora) {
  const antes = { fecha: item.fecha ?? null, hora: item.hora ?? null };
  const propio = antes.fecha === fecha ? {} : cambioDeFecha(item, fecha);
  if (item.rec && item.dia && 'hora' in item.dia) {
    propio.dia = sinCampos(item.dia, ['hora']);
  }
  if (item.rec) {
    if (antes.hora !== hora) guardar(REC, item.rec, { hora });
    if (!vacio(propio)) guardarPropio(item, propio);
  } else {
    guardarPropio(item, { ...propio, hora });
  }
  return () => {
    if (item.rec) guardar(REC, item.rec, { hora: antes.hora });
    const vuelta = item.rec ? {} : { hora: antes.hora };
    if ('dia' in propio) vuelta.dia = item.dia;
    if (antes.fecha !== fecha) {
      Object.assign(vuelta, { fecha: antes.fecha, movidas: sumar(-1) });
    }
    if (!vacio(vuelta)) guardar(COL, item.id, vuelta);
  };
}

// Duración en minutos (null = sin duración). En una 🔁, de todas.
export function ponerDuracion(item, duracion) {
  if (item.rec) {
    guardar(REC, item.rec, { duracion });
    if (item.dia && 'duracion' in item.dia) {
      guardarPropio(item, { dia: sinCampos(item.dia, ['duracion']) });
    }
  } else {
    guardarPropio(item, { duracion });
  }
}

// Hora y/o duración de ESTE día (acomodar desde la lista). En una 🔁
// no cambia la serie: va en `dia` y gana sobre la plantilla. `otros`:
// más campos propios (p. ej. orden). Regresa deshacer.
export function ponerDelDia(item, campos, otros = {}) {
  const previo = (claves) => Object.fromEntries(
    claves.map((k) => [k, item[k] ?? null]));
  if (item.rec) {
    const dia = { ...(item.dia ?? {}), ...campos };
    const antes = { dia: diaComo(item.dia, dia), ...previo(Object.keys(otros)) };
    guardarPropio(item, { dia, ...otros });
    return () => guardar(COL, item.id, antes);
  }
  const todo = { ...campos, ...otros };
  const antes = previo(Object.keys(todo));
  guardarPropio(item, todo);
  return () => guardar(COL, item.id, antes);
}

// `dia` sin esos campos (null si ya no queda nada).
function sinCampos(dia, claves) {
  const r = Object.fromEntries(
    Object.entries(dia).filter(([k]) => !claves.includes(k)));
  return diaComo(r, dia);
}

// Para dejar `dia` exactamente como `nuevo` cuando ahorita es `actual`:
// guardar mezcla los mapas, así que lo que sobra se manda a quitar
// (si no, una hora vieja de ese día se queda pegada y gana).
function diaComo(nuevo, actual) {
  if (!nuevo || !Object.keys(nuevo).length) return null;
  const r = { ...nuevo };
  for (const k of Object.keys(actual ?? {})) if (!(k in nuevo)) r[k] = quitar();
  return r;
}

// Categoría (null = sin categoría). En una 🔁, de todas. Regresa
// deshacer.
export function ponerCategoria(item, categoria) {
  const antes = item.categoria ?? null;
  if (item.rec) {
    guardar(REC, item.rec, { categoria });
    return () => guardar(REC, item.rec, { categoria: antes });
  }
  guardarPropio(item, { categoria });
  return () => guardar(COL, item.id, { categoria: antes });
}

// ★ para esta semana (backlog).
export function ponerEstrella(item, estrella) {
  guardarPropio(item, { estrella });
}

// Lugar en la lista (orden a mano). Regresa deshacer.
export function reordenar(item, orden) {
  const antes = item.orden ?? null;
  guardarPropio(item, { orden });
  return () => guardar(COL, item.id, { orden: antes });
}

export function palomear(item) {
  const hecha = !item.hecha;
  guardarPropio(item, {
    hecha, hechaEn: hecha ? Date.now() : null,
    ...(hecha && item.descanso ? { descanso: false } : {}),
  });
}

// 💤 Día de descanso (ejercicio): no se hizo, pero vale.
export function ponerDescanso(item, descanso) {
  guardarPropio(item, descanso
    ? { descanso: true, hecha: false, hechaEn: null } : { descanso: false });
}

export function borrarItem(item) {
  guardarPropio(item, { borrado: true });
  return () => guardar(COL, item.id, { borrado: false });
}

// Borra esta y deja de repetir las siguientes.
export function borrarSerie(item) {
  guardar(REC, item.rec, { borrado: true });
  const deshacer = borrarItem(item);
  return () => {
    guardar(REC, item.rec, { borrado: false });
    deshacer();
  };
}

function elegir(obj, claves) {
  return Object.fromEntries(claves.map((k) => [k, obj[k] ?? null]));
}

const igual = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

// Solo los campos que cambiaron.
function distintos(antes, campos) {
  return Object.fromEntries(
    Object.entries(campos).filter(([k, v]) => !igual(antes[k], v)));
}

const vacio = (o) => Object.keys(o).length === 0;

// c = { ...CAMPOS_PLANTILLA, fecha, regla, hecha }
export function guardarEdicion(item, c, hoyT = hoy()) {
  const plantilla = elegir(c, CAMPOS_PLANTILLA);
  const propio = {};
  if ((item.fecha ?? null) !== c.fecha) {
    Object.assign(propio, cambioDeFecha(item, c.fecha));
  }
  if (!!item.hecha !== c.hecha) {
    propio.hecha = c.hecha;
    propio.hechaEn = c.hecha ? Date.now() : null;
  }

  if (item.rec && !c.regla) {
    // Deja de repetir: esta se queda como actividad suelta.
    guardar(REC, item.rec, { borrado: true });
    guardarPropio(item, { ...plantilla, ...propio, rec: null });
  } else if (item.rec) {
    // Nombre, hora, duración, pasos y regla cambian en todas.
    const deTodas = distintos(item, { ...plantilla, regla: c.regla });
    if (!vacio(deTodas)) guardar(REC, item.rec, deTodas);
    // Si cambió la hora o la duración de la serie, este día la sigue.
    const delDia = ['hora', 'duracion'].filter((k) => k in deTodas);
    if (item.dia && delDia.some((k) => k in item.dia)) {
      propio.dia = sinCampos(item.dia, delDia);
    }
    if (!vacio(propio)) guardarPropio(item, propio);
  } else if (c.regla) {
    // Se vuelve repetición a partir de su fecha.
    const rec = nuevoId();
    const desde = c.fecha || hoyT;
    // Primero la actividad (ya "usa" ese día) y luego la plantilla:
    // así nunca se ve un instante repetida (ella + su día virtual).
    guardar(COL, item.id, {
      ...plantilla, ...propio, rec, instancia: desde, fecha: desde,
    });
    guardar(REC, rec, {
      ...plantilla, regla: c.regla, desde,
      creado: Date.now(), orden: item.orden ?? Date.now(),
    });
  } else {
    const cambios = { ...distintos(item, plantilla), ...propio };
    if (!vacio(cambios)) guardar(COL, item.id, cambios);
  }
}

// Nueva desde el editor (dejar picado "Agregar"): se crea ya con su
// fecha (no cuenta como movida) y luego toma lo demás.
export function crearConDetalle(c, hoyT, extra = {}) {
  const base = {
    nombre: c.nombre, rapida: c.rapida, fecha: c.fecha,
    categoria: c.categoria, ...extra,
  };
  const orden = Date.now();
  const id = crear({ ...base, orden });
  guardarEdicion({ id, ...base, orden }, c, hoyT);
}

// Las categorías que se usan y aún no tienen su documento (color y
// sección fija en el backlog). Solo con los datos del servidor.
export function asegurarCategorias(datos) {
  for (const c of nuevas(usadasEnOrden(datos), datos.categorias)) {
    guardar('categorias', c.id, {
      nombre: c.nombre, color: c.color, creado: Date.now(),
    });
  }
}
