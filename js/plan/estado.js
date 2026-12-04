// Datos del plan en memoria, al día con Firestore.
import { escuchar } from '../nucleo/datos.js?v=2';

const datos = { actividades: [], plantillas: new Map() };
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
  if (e.includes('local') || e.length < 2) return 'local';
  return 'ok';
}

function avisar() {
  const n = nube();
  oyentes.forEach((fn) => fn(datos, n));
}

// Empieza a escuchar; regresa la función para dejar de escuchar.
export function empezar() {
  const quitar = [
    escuchar('actividades', (lista, e) => {
      datos.actividades = lista;
      estados.actividades = e;
      avisar();
    }),
    escuchar('recurrentes', (lista, e) => {
      datos.plantillas = new Map(lista.map((t) => [t.id, t]));
      estados.recurrentes = e;
      avisar();
    }),
  ];
  return () => {
    quitar.forEach((fn) => fn());
    datos.actividades = [];
    datos.plantillas = new Map();
    for (const k of Object.keys(estados)) delete estados[k];
  };
}
