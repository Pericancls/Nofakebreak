// 🎯 Objetivos de la semana, 🏃 contador y la precarga del 10 dic.
import { test, expect } from '@playwright/test';
import {
  franja, semanaAEditar, META, diasDescanso, puedeDescansar,
} from '../../js/objetivos/semana.js';
import { semilla } from '../../js/semillas/dic-10.js';
import { semilla as semilla4 } from '../../js/semillas/dic-4.js';
import { faltan } from '../../js/semillas/faltan.js';
import { delDia } from '../../js/plan/listas.js';

const datos = (extra = {}) => ({
  actividades: [], bloques: [], plantillas: new Map(), objetivos: [],
  ...extra,
});

test('el domingo se editan los de la semana que viene', () => {
  expect(semanaAEditar('2026-12-10')).toBe('2026-12-07'); // jueves
  expect(semanaAEditar('2026-12-07')).toBe('2026-12-07'); // lunes
  expect(semanaAEditar('2026-12-13')).toBe('2026-12-14'); // domingo
});

test('franja: objetivos de la semana y días con ejercicio', () => {
  const vacia = franja('2026-12-10', datos());
  expect(vacia).toEqual({ lunes: '2026-12-07', lista: ['', '', ''],
    meta: META, hechos: 0, descansos: 0 });

  const d = datos({
    objetivos: [{ id: '2026-12-07', lista: ['Uno', ' Dos '], meta: 3 }],
    actividades: [
      // Dos el mismo día cuentan una vez; la de la otra semana no.
      { id: 'a', nombre: 'Ejercicio', fecha: '2026-12-08', hecha: true },
      { id: 'b', nombre: 'Correr', categoria: 'Ejercicio',
        fecha: '2026-12-08', hecha: true },
      { id: 'c', nombre: 'Correr', categoria: 'Ejercicio',
        fecha: '2026-12-10', hecha: true },
      { id: 'd', nombre: 'Correr', categoria: 'Ejercicio',
        fecha: '2026-12-06', hecha: true },
      { id: 'e', nombre: 'Correr', categoria: 'Ejercicio',
        fecha: '2026-12-09', hecha: false },
    ],
  });
  expect(franja('2026-12-10', d)).toEqual({ lunes: '2026-12-07',
    lista: ['Uno', 'Dos', ''], meta: 3, hechos: 2, descansos: 0 });
  // Semana nueva sin objetivos: vacía y meta 5.
  expect(franja('2026-12-14', d).meta).toBe(META);
});

test('💤 descansos: solo 2 días a la semana', () => {
  const des = (id, fecha, extra = {}) => ({
    id, nombre: 'Comodín', categoria: 'Ejercicio', fecha, descanso: true,
    ...extra,
  });
  const d = datos({ actividades: [
    des('a', '2026-12-08'),
    des('b', '2026-12-08'), // mismo día: cuenta uno
    des('c', '2026-12-06'), // otra semana
    des('x', '2026-12-09', { borrado: true }),
  ] });
  expect(diasDescanso('2026-12-10', d)).toBe(1);
  expect(puedeDescansar('2026-12-10', d)).toBe(true);
  d.actividades.push(des('e', '2026-12-10'));
  expect(franja('2026-12-11', d).descansos).toBe(2);
  // Ya van 2: otro día no; el mismo día sí.
  expect(puedeDescansar('2026-12-12', d)).toBe(false);
  expect(puedeDescansar('2026-12-08', d)).toBe(true);
  // La semana que viene empieza en cero.
  expect(puedeDescansar('2026-12-14', d)).toBe(true);
});

test('precarga del 10 dic: ejercicio 🔁, 30 tareas y objetivos', () => {
  const s = semilla(1000);
  const rec = s.filter((x) => x.col === 'recurrentes');
  expect(rec.map((r) => r.campos.nombre)).toEqual(['CrossFit',
    'Carrera larga', 'Comodín: correr 8-10 km + estiramientos']);
  expect(rec.every((r) => r.campos.hora === '06:00'
    && r.campos.desde === '2026-12-10'
    && r.campos.categoria === 'Ejercicio')).toBe(true);
  expect(s.filter((x) => x.col === 'actividades')).toHaveLength(30);
  expect(s.find((x) => x.col === 'objetivos').campos.meta).toBe(3);
  // Ids únicos.
  expect(new Set(s.map((x) => `${x.col}/${x.id}`)).size).toBe(s.length);

  // Cómo se ve: jueves 10 con el comodín a las 6 y en orden de hora.
  const plantillas = new Map(rec.map((r) => [r.id, { id: r.id, ...r.campos }]));
  const actividades = s.filter((x) => x.col === 'actividades')
    .map((x) => ({ id: x.id, ...x.campos }));
  const jue = delDia('2026-12-10', { actividades, plantillas }, '2026-12-09');
  expect(jue.map((a) => a.hora)).toEqual(
    ['06:00', '09:00', '09:30', '10:00', '10:30', '16:00']);
  expect(jue[0].nombre).toMatch(/^Comodín/);
  // Lunes 14: CrossFit; miércoles 9 (antes de empezar): nada.
  const lun = delDia('2026-12-14', { actividades, plantillas }, '2026-12-09');
  expect(lun[0].nombre).toBe('CrossFit');
  expect(delDia('2026-12-09', { actividades, plantillas }, '2026-12-09'))
    .toEqual([]);
});

test('faltan: no duplica, no revive y no carga días pasados', () => {
  const s = semilla(1000);
  const nada = datos();
  expect(faltan(s, nada, '2026-12-09')).toHaveLength(s.length);
  // El viernes 11 ya no carga lo del jueves ni de antes.
  const vie = faltan(s, nada, '2026-12-11');
  expect(vie.filter((x) => x.col === 'actividades')).toHaveLength(25);
  // Lo que ya existe (aunque esté borrado) no se vuelve a cargar.
  const hay = datos({
    actividades: [{ id: 'plan-10dic-2026-12-10-0', borrado: true }],
    plantillas: new Map([['plan-10dic-r0', { borrado: true }]]),
    objetivos: [{ id: '2026-12-07' }],
  });
  expect(faltan(s, hay, '2026-12-09')).toHaveLength(s.length - 3);
  // La precarga vieja (sin col) sigue funcionando.
  expect(faltan(semilla4(1), nada, '2026-12-09')
    .every((x) => x.col === 'actividades')).toBe(true);
});
