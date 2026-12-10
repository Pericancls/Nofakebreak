// Datos de la app en memoria, al día con Firestore.
// datos = { actividades, plantillas (Map), bloques, rapidos, historial,
//   objetivos, categorias }
import { escuchar } from '../nucleo/datos.js?v=16';

// colección → cómo se guarda en `datos`.
const COLECCIONES = {
  actividades: (l) => ['actividades', l],
  recurrentes: (l) => ['plantillas', new Map(l.map((t) => [t.id, t]))],
  bloques: (l) => ['bloques', l], // cronómetro (js/crono/)
  rapidos: (l) => ['rapidos', l], // botones rápidos (js/crono/)
  historial: (l) => ['historial', l], // registro de la v1 (js/historial/)
  objetivos: (l) => ['objetivos', l], // 🎯 de la semana (js/objetivos/)
  categorias: (l) => ['categorias', l], // color y sección (plan/categorias.js)
};

const vacios = () => ({
  actividades: [], plantillas: new Map(), bloques: [], rapidos: [],
  historial: [], objetivos: [], categorias: [],
});

const datos = vacios();
const estados = {};
const oyentes = new Set();

export const leer = () => datos;

// fn(datos, estadoNube) en cada cambio.
export function alCambiar(fn) {
  oyentes.add(fn);
}

function nube() {
  const e = Object.values(estados);
  if (e.includes('pendiente')) return 'pendiente';
  const todas = e.length === Object.keys(COLECCIONES).length;
  if (e.includes('local') || !todas) return 'local';
  return 'ok';
}

function avisar() {
  const n = nube();
  oyentes.forEach((fn) => fn(datos, n));
}

// Empieza a escuchar; regresa la función para dejar de escuchar.
export function empezar() {
  const quitar = Object.entries(COLECCIONES).map(([col, poner]) =>
    escuchar(col, (lista, e) => {
      const [clave, valor] = poner(lista);
      datos[clave] = valor;
      estados[col] = e;
      avisar();
    }));
  return () => {
    quitar.forEach((fn) => fn());
    Object.assign(datos, vacios());
    for (const k of Object.keys(estados)) delete estados[k];
  };
}
