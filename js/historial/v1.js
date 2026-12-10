// Historial de la v1 (lógica pura). La v1 guardaba todo en un solo
// documento users/{uid}: { plans, log, bl, recs, … }.
// - log (registro viejo) → "archivo": se ve en el Registro, NO cuenta
//   en métricas. Un doc por día en v2/{uid}/historial/{fecha}.
// - bl (backlog), recs (🔁) y plans de hoy en adelante → lista para que
//   David palomee lo que sigue vivo. Ids fijos `v1-<id>`: no duplica
//   aunque se pase desde dos dispositivos.
import { aTexto } from '../util/fechas.js?v=16';

const MIN = 60_000;

// Registro viejo → Map(fecha → [{ nombre, inicio, fin }]).
export function historialV1(log = []) {
  const dias = new Map();
  const poner = (nombre, inicio, fin) => {
    if (!(fin > inicio)) return;
    const f = aTexto(new Date(inicio));
    if (!dias.has(f)) dias.set(f, []);
    dias.get(f).push({ nombre, inicio, fin });
  };
  for (const e of log) {
    const nombre = e.n || 'Sin nombre';
    const segs = (e.segs || []).filter((s) => s.s && s.e);
    if (segs.length) {
      segs.forEach((s) => poner(nombre, s.s, s.e));
    } else if (e.d && e.h && e.real) {
      const [a, m, d] = e.d.split('-').map(Number);
      const [h, mi] = e.h.split(':').map(Number);
      const ini = new Date(a, m - 1, d, h, mi).getTime();
      poner(nombre, ini, ini + Math.round(e.real * MIN));
    }
  }
  for (const l of dias.values()) l.sort((x, y) => x.inicio - y.inicio);
  return dias;
}

// v1: días 0 = lunes … 6 = domingo. v2: 0 = domingo.
const dia2 = (d) => (d + 1) % 7;

function regla(r) {
  if (r.type === 'week') return { tipo: 'semana', dias: (r.days || []).map(dia2) };
  if (r.type === 'monthday') return { tipo: 'mes', dia: r.md };
  if (r.type === 'nth') return { tipo: 'nesimo', n: r.nth, dia: dia2(r.wd) };
  return null;
}

function duracionRec(r) {
  if (r.start && r.end) {
    const [a, b] = r.start.split(':').map(Number);
    const [c, e] = r.end.split(':').map(Number);
    let m = c * 60 + e - (a * 60 + b);
    if (m <= 0) m += 1440;
    return m;
  }
  return r.dur || null;
}

const extras = (a) => ({
  traslado: !!a.tr, candado: a.lk ?? null,
});

// Lo que puede seguir vivo: [{ grupo, id, col, nombre, detalle, campos }].
export function pendientesV1(doc, hoyT, ahora = Date.now()) {
  const r = [];
  for (const b of doc.bl || []) {
    if (!b?.n) continue;
    r.push({
      grupo: 'Backlog', id: `v1-${b.id}`, col: 'actividades', nombre: b.n,
      detalle: b.quick ? '⚡' : (b.m ? `${b.m} min` : ''),
      campos: {
        nombre: b.n, fecha: null, rapida: !!b.quick,
        duracion: b.quick ? null : (b.m || null), orden: b.c || ahora,
        creado: b.c || ahora, ...extras(b),
      },
    });
  }
  for (const t of doc.recs || []) {
    if (!t?.n || t.del || (t.until && t.until < hoyT) || !regla(t)) continue;
    r.push({
      grupo: '🔁 Repetidas', id: `v1-${t.id}`, col: 'recurrentes',
      nombre: t.n, detalle: t.start || '',
      campos: {
        nombre: t.n, regla: regla(t), desde: t.from > hoyT ? t.from : hoyT,
        hora: t.start || null, duracion: duracionRec(t), rapida: false,
        pasos: [], orden: ahora, creado: ahora, ...extras(t),
      },
    });
  }
  const fechas = Object.keys(doc.plans || {}).filter((k) => k >= hoyT).sort();
  for (const k of fechas) {
    for (const a of doc.plans[k] || []) {
      if (!a?.n || a.done || a.rid) continue; // las 🔁 van arriba
      r.push({
        grupo: 'Plan', id: `v1-${a.id}`, col: 'actividades', nombre: a.n,
        detalle: `${k.slice(5)}${a.t ? ` ${a.t}` : ''}`,
        campos: {
          nombre: a.n, fecha: k, hora: a.t || null, rapida: !!a.quick,
          duracion: a.quick ? null : (a.m || null), orden: ahora,
          creado: ahora, ...extras(a),
        },
      });
    }
  }
  return r;
}

// ¿Ya hay algo con ese nombre en la v2? (no se palomea solo)
export function yaEsta(nombre, datos) {
  const n = nombre.trim().toLowerCase();
  return [...datos.actividades, ...datos.plantillas.values()]
    .some((a) => !a.borrado && a.nombre?.trim().toLowerCase() === n);
}
