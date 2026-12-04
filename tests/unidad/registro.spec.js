// Registro: tramos por día, minutos sin contar doble, calendario y
// edición de horas.
import { test, expect } from '@playwright/test';
import {
  tramos, minutos, porDia, semanas, nuevasHoras, horaDe,
} from '../../js/registro/dia.js';

const ms = (d, h, m) => new Date(2026, 11, d, h, m).getTime();

test('tramos del día, recortados en la medianoche', () => {
  const bloques = [
    { id: 'a', nombre: 'A', inicio: ms(4, 9, 0), fin: ms(4, 9, 30) },
    { id: 'b', nombre: 'B', inicio: ms(4, 23, 30), fin: ms(5, 0, 45) },
    { id: 'c', nombre: 'C', inicio: ms(4, 10, 0), fin: ms(4, 11, 0), borrado: true },
  ];
  const r = tramos(bloques, '2026-12-04', ms(5, 12, 0));
  expect(r.map((t) => [t.bloque.id, t.ini, t.fin])).toEqual([
    ['a', 540, 570], ['b', 1410, 1440]]);
  const sig = tramos(bloques, '2026-12-05', ms(5, 12, 0));
  expect(sig.map((t) => [t.bloque.id, t.ini, t.fin])).toEqual([['b', 0, 45]]);
  const dias = porDia(bloques, ms(5, 12, 0));
  expect(dias.get('2026-12-04')).toBe(60);
  expect(dias.get('2026-12-05')).toBe(45);
});

test('2 a la vez no cuentan doble; lo que corre llega hasta ahora', () => {
  const bloques = [
    { id: 'a', inicio: ms(4, 9, 0), fin: ms(4, 10, 0) },
    { id: 'b', inicio: ms(4, 9, 30), fin: null },
  ];
  const r = tramos(bloques, '2026-12-04', ms(4, 10, 30));
  expect(minutos(r)).toBe(90);
  expect(r.find((t) => t.bloque.id === 'b').corre).toBe(true);
  expect(r.map((t) => t.cols)).toEqual([2, 2]);
});

test('calendario: semanas de lunes a domingo', () => {
  const s = semanas(2026, 11); // dic 2026: empieza en martes
  expect(s[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03',
    '2026-12-04', '2026-12-05', '2026-12-06']);
  expect(s.at(-1).filter(Boolean).at(-1)).toBe('2026-12-31');
});

test('editar horas: solo lo que cambió; fin antes del inicio = día siguiente', () => {
  const b = { inicio: ms(4, 9, 0) + 15_000, fin: ms(4, 9, 40) + 20_000 };
  const ahora = ms(5, 12, 0);
  expect(nuevasHoras(b, { inicio: '09:00', fin: '09:40' }, ahora))
    .toEqual({ campos: {} });
  expect(nuevasHoras(b, { inicio: '08:30', fin: horaDe(b.fin) }, ahora))
    .toEqual({ campos: { inicio: ms(4, 8, 30) } });
  expect(nuevasHoras(b, { inicio: '09:00', fin: '00:30' }, ahora))
    .toEqual({ campos: { fin: ms(5, 0, 30) } });
  expect(nuevasHoras(b, { inicio: '10:00', fin: '09:40' }, ahora).error)
    .toMatch(/antes del fin/);
  expect(nuevasHoras(b, { inicio: '09:00', fin: '13:00' }, ms(4, 12, 0)).error)
    .toMatch(/después de ahora/);
});
