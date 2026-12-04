// Cómo cuenta el cronómetro.
import { test, expect } from '@playwright/test';
import {
  corriendo, transcurrido, pantalla, reloj, seAcabo,
} from '../../js/crono/tiempo.js';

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

test('cuenta hacia atrás y al pasarse sigue con +mm:ss', () => {
  expect(pantalla(0, 30)).toEqual({ texto: '30:00', extra: false });
  expect(pantalla(29 * MIN + 30_500, 30).texto).toBe('00:30');
  expect(pantalla(30 * MIN, 30)).toEqual({ texto: '+00:00', extra: true });
  expect(pantalla(32 * MIN + 5000, 30)).toEqual({ texto: '+02:05', extra: true });
  expect(pantalla(75 * MIN, null).texto).toBe('1:15:00');
  expect(reloj(61_000)).toBe('01:01');
  expect(seAcabo(30 * MIN, 30)).toBe(true);
  expect(seAcabo(30 * MIN, null)).toBe(false);
});
