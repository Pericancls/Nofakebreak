// Categorías con color y secciones que se quedan en el backlog.
import { test, expect } from '@playwright/test';
import {
  slug, nuevas, guardadas, colores, paraElegir, PALETA,
} from '../../js/plan/categorias.js';
import { porCategoria, usadasEnOrden } from '../../js/plan/listas.js';

const datos = (actividades, categorias = [], plantillas = []) => ({
  actividades, categorias, plantillas: new Map(plantillas.map((t) => [t.id, t])),
});

test('slug: mismo id en todos los dispositivos', () => {
  expect(slug('PICUM – Clientes')).toBe('picum-clientes');
  expect(slug('  Mañana Él ')).toBe('manana-el');
});

test('nuevas: primer color libre, sin repetir ni revivir', () => {
  const docs = [{ id: 'boda', nombre: 'Boda', color: PALETA[0] },
    { id: 'casa', nombre: 'Casa', color: PALETA[2], borrado: true }];
  const r = nuevas(['Boda', 'Casa', 'Personal', 'Trabajo', 'personal'], docs);
  expect(r).toEqual([
    { id: 'personal', nombre: 'Personal', color: PALETA[1] },
    { id: 'trabajo', nombre: 'Trabajo', color: PALETA[2] },
  ]);
  expect(guardadas(docs)).toEqual(['Boda']);
  expect(colores(docs).get('Boda')).toBe(PALETA[0]);
});

test('las guardadas salen aunque estén vacías, en su orden', () => {
  const d = datos([
    { id: 'a', nombre: 'Anillos', categoria: 'Boda', creado: 1, fecha: null },
    { id: 'b', nombre: 'CrossFit hoy', categoria: 'Ejercicio', creado: 5,
      fecha: '2026-12-10' },
  ], [{ id: 'casa', nombre: 'Casa', creado: 3 }],
  [{ id: 'r', nombre: 'Correr', categoria: 'Ejercicio', creado: 2 }]);
  expect(usadasEnOrden(d)).toEqual(['Boda', 'Ejercicio', 'Casa']);
  const g = porCategoria([d.actividades[0]], d, ['Ejercicio', 'Casa']);
  expect(g.map((x) => [x.categoria, x.items.length]))
    .toEqual([['Boda', 1], ['Ejercicio', 0], ['Casa', 0]]);
});

test('paraElegir: guardadas y usadas, en orden, y Otros al final', () => {
  const docs = [{ id: 'trabajo', nombre: 'Trabajo' },
    { id: 'casa', nombre: 'Casa', borrado: true }];
  expect(paraElegir(['Otros', 'Boda', 'Trabajo', ' Casa '], docs))
    .toEqual(['Boda', 'Casa', 'Trabajo', 'Otros']);
  expect(paraElegir([], [])).toEqual(['Otros']);
});
