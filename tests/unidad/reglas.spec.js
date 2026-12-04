// Lógica pura de fechas y repeticiones (corre en Node, sin navegador).
import { test, expect } from '@playwright/test';
import { cumple, describir, reglaDesde } from '../../js/plan/reglas.js';
import { sumarDias, etiqueta } from '../../js/util/fechas.js';

const dias = (desde, n) =>
  Array.from({ length: n }, (_, i) => sumarDias(desde, i));
const que = (regla, desde, n) => dias(desde, n).filter((d) => cumple(regla, d));

test('fechas: suma días cruzando mes y año', () => {
  expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01');
  expect(sumarDias('2027-03-01', -1)).toBe('2027-02-28');
  expect(etiqueta('2026-12-05', '2026-12-04')).toBe('Mañana');
  expect(etiqueta('2026-12-07', '2026-12-04')).toBe('lun 7 dic');
});

test('semana: lunes, miércoles y viernes', () => {
  const r = { tipo: 'semana', dias: [1, 3, 5] };
  expect(que(r, '2026-12-07', 7))
    .toEqual(['2026-12-07', '2026-12-09', '2026-12-11']);
  expect(describir(r)).toBe('lun, mié, vie');
  expect(describir({ tipo: 'semana', dias: [1, 2, 3, 4, 5] })).toBe('lun a vie');
  expect(describir({ tipo: 'semana', dias: [0, 6] })).toBe('sáb, dom');
});

test('mes: el 31 cae en el último día de meses cortos', () => {
  const r = { tipo: 'mes', dia: 31 };
  expect(que(r, '2027-01-01', 120))
    .toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
});

test('n-ésimo: 1er lunes y último viernes', () => {
  expect(que({ tipo: 'nesimo', n: 1, dia: 1 }, '2026-12-01', 62))
    .toEqual(['2026-12-07', '2027-01-04']);
  expect(que({ tipo: 'nesimo', n: -1, dia: 5 }, '2026-12-01', 62))
    .toEqual(['2026-12-25', '2027-01-29']);
  expect(describir({ tipo: 'nesimo', n: 2, dia: 3 }))
    .toBe('2º miércoles del mes');
});

test('regla por defecto a partir de una fecha', () => {
  expect(reglaDesde('semana', '2026-12-04')).toEqual({ tipo: 'semana', dias: [5] });
  expect(reglaDesde('mes', '2026-12-04')).toEqual({ tipo: 'mes', dia: 4 });
  expect(reglaDesde('nesimo', '2026-12-25'))
    .toEqual({ tipo: 'nesimo', n: -1, dia: 5 });
});
