// Medir: hecho vs planeado, tiempo 5–23, dormir, ejercicio, pasos.
import { test, expect } from '@playwright/test';
import {
  planDelDia, registrado, dormir, ejercicio, masMovidas, hipotesisPasos,
  semana, revision,
} from '../../js/medir/calculo.js';

const ms = (d, h, m) => new Date(2026, 11, d, h, m).getTime();
const D = '2026-12-02'; // miércoles
const datos = (actividades = [], bloques = [], plantillas = []) => ({
  actividades, bloques, plantillas: new Map(plantillas.map((t) => [t.id, t])),
});

test('semana de lunes a domingo', () => {
  expect(semana(D)).toEqual(['2026-11-30', '2026-12-01', D, '2026-12-03',
    '2026-12-04', '2026-12-05', '2026-12-06']);
});

test('hecho vs planeado cuenta las 🔁 que nunca se tocaron', () => {
  const d = datos([
    { id: 'a', fecha: D, hecha: true }, { id: 'b', fecha: D },
    { id: 'c', fecha: D, borrado: true },
    { id: 'r_x', rec: 'r', instancia: '2026-12-01', fecha: '2026-12-01', hecha: true },
  ], [], [{ id: 'r', nombre: 'Junta', regla: { tipo: 'semana', dias: [1, 2, 3] },
    desde: '2026-11-01', creado: ms(1, 0, 0) }]);
  expect(planDelDia(D, d)).toEqual({ planeadas: 3, hechas: 1 });
  expect(planDelDia('2026-12-01', d)).toEqual({ planeadas: 1, hechas: 1 });
});

test('tiempo registrado solo entre 5:00 y 23:00; dormir y ejercicio', () => {
  const b = [
    { id: '1', nombre: 'Ejercicio', inicio: ms(2, 4, 30), fin: ms(2, 5, 30) },
    { id: '2', nombre: 'Leer', inicio: ms(2, 22, 30), fin: ms(2, 23, 40) },
  ];
  const d = datos([], b);
  expect(registrado(D, b, ms(3, 9, 0))).toBe(60); // 30 + 30
  expect(dormir(D, d)).toBe(23 * 60 + 40);
  expect(ejercicio(D, d)).toBe(true);
  expect(ejercicio('2026-12-03', d)).toBe(false);
});

test('lo más movido y la hipótesis de los pasos', () => {
  const d = datos([
    { id: 'a', nombre: 'Planos', fecha: D, movidas: 4, pasos: ['x'], hecha: true },
    { id: 'b', nombre: 'Cotizar', fecha: D, movidas: 3 },
    { id: 'c', nombre: 'Llamar', fecha: D, movidas: 1 },
    { id: 'd', nombre: 'Backlog', fecha: null, movidas: 0 },
  ]);
  expect(masMovidas(d).map((m) => [m.nombre, m.desglosar]))
    .toEqual([['Cotizar', true], ['Llamar', false]]);
  const h = hipotesisPasos(d, '2026-12-04');
  expect(h.con).toEqual({ n: 1, terminadas: 100, movidas: 4 });
  expect(h.sin).toEqual({ n: 2, terminadas: 0, movidas: 2 });
});

test('revisión: días futuros sin dato', () => {
  const r = revision(D, datos(), '2026-12-03', ms(3, 12, 0));
  expect(r.dias.map((x) => x.planeadas)).toEqual([0, 0, 0, 0, null, null, null]);
  expect(r.dias.map((x) => x.dormir === null)).toEqual(Array(7).fill(true));
});

test('ejercicio también por categoría (🔁 sin tocar y bloque)', () => {
  const t = { id: 'cf', nombre: 'CrossFit', categoria: 'Ejercicio',
    regla: { tipo: 'semana', dias: [3] } };
  // Palomeada: el documento de la 🔁 solo trae rec (nombre y categoría
  // salen de la plantilla).
  const hecha = datos([{ id: `cf_${D}`, rec: 'cf', instancia: D, fecha: D,
    hecha: true }], [], [t]);
  expect(ejercicio(D, hecha)).toBe(true);
  // Con cronómetro en un día virtual (el bloque apunta a `cf_fecha`).
  const b = [{ id: '1', actividad: 'cf_2026-12-03', nombre: 'CrossFit',
    inicio: ms(3, 6, 0), fin: ms(3, 7, 0) }];
  expect(ejercicio('2026-12-03', datos([], b, [t]))).toBe(true);
  expect(ejercicio('2026-12-03', datos([], b, []))).toBe(false);
});
