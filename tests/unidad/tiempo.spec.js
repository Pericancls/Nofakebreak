// Tiempo registrado en bloques.
import { test, expect } from '@playwright/test';
import { corriendo, transcurrido } from '../../js/crono/tiempo.js';

const MIN = 60_000;
const bloques = [
  { id: '1', actividad: 'a', inicio: 0, fin: 10 * MIN },
  { id: '2', actividad: 'a', inicio: 20 * MIN, fin: null },
  { id: '3', actividad: 'b', inicio: 5 * MIN, fin: null },
  { id: '4', actividad: 'a', inicio: 0, fin: 99 * MIN, borrado: true },
];

test('suma solo sus bloques; el abierto cuenta hasta ahora', () => {
  expect(transcurrido(bloques, 'a', 25 * MIN)).toBe(15 * MIN);
  expect(transcurrido(bloques, 'b', 25 * MIN)).toBe(20 * MIN);
  expect(corriendo(bloques).map((b) => b.id)).toEqual(['3', '2']);
});
