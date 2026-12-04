// Traer de la v1: registro viejo como archivo y lo que puede seguir vivo.
import { test, expect } from '@playwright/test';
import { historialV1, pendientesV1 } from '../../js/historial/v1.js';

const ms = (d, h, m) => new Date(2026, 10, d, h, m).getTime();

test('registro viejo: por día, con tramos o con hora + minutos', () => {
  const dias = historialV1([
    { d: '2026-11-20', h: '9:00', n: 'Cotizar', real: 30,
      segs: [{ s: ms(20, 9, 0), e: ms(20, 9, 20) }, { s: ms(20, 10, 0), e: ms(20, 10, 10) }] },
    { d: '2026-11-21', h: '8:00', n: 'Ejercicio', real: 25 },
    { d: '2026-11-21', h: '7:00', n: 'Roto', real: 0 },
  ]);
  expect([...dias.keys()]).toEqual(['2026-11-20', '2026-11-21']);
  expect(dias.get('2026-11-20')).toHaveLength(2);
  expect(dias.get('2026-11-21')).toEqual([
    { nombre: 'Ejercicio', inicio: ms(21, 8, 0), fin: ms(21, 8, 25) }]);
});

test('pendientes: backlog, 🔁 vivas y plan de hoy en adelante', () => {
  const r = pendientesV1({
    bl: [{ id: 'b1', n: 'Cabecera', m: 60, c: 5 }, { id: 'b2', n: 'Pagar', quick: true, m: 5 }],
    recs: [
      { id: 'r1', n: 'Junta', type: 'week', days: [0, 2], start: '9:00', end: '10:30', from: '2026-01-01', until: '9999-12-31' },
      { id: 'r2', n: 'Vieja', type: 'monthday', md: 3, until: '2026-11-01' },
      { id: 'r3', n: 'Borrada', type: 'week', days: [1], del: true },
      { id: 'r4', n: 'Último vie', type: 'nth', nth: -1, wd: 4, from: '2026-12-20' },
    ],
    plans: {
      '2026-12-01': [{ id: 'p0', n: 'Pasada', m: 30 }],
      '2026-12-05': [
        { id: 'p1', n: 'Obra', m: 60, t: '11:00', tr: true },
        { id: 'p2', n: 'Hecha', m: 30, done: true },
        { id: 'p3', n: 'Junta', rid: 'r1', m: 90 },
      ],
    },
  }, '2026-12-04', 1);
  expect(r.map((p) => `${p.grupo}|${p.id}`)).toEqual([
    'Backlog|v1-b1', 'Backlog|v1-b2', '🔁 Repetidas|v1-r1', '🔁 Repetidas|v1-r4', 'Plan|v1-p1',
  ]);
  const junta = r.find((p) => p.id === 'v1-r1').campos;
  expect(junta.regla).toEqual({ tipo: 'semana', dias: [1, 3] }); // lun y mié
  expect(junta.duracion).toBe(90);
  expect(junta.desde).toBe('2026-12-04');
  expect(r.find((p) => p.id === 'v1-r4').campos.regla).toEqual({ tipo: 'nesimo', n: -1, dia: 5 });
  expect(r.find((p) => p.id === 'v1-r4').campos.desde).toBe('2026-12-20');
  expect(r.find((p) => p.id === 'v1-p1').campos).toMatchObject({
    fecha: '2026-12-05', hora: '11:00', traslado: true, duracion: 60 });
  expect(r.find((p) => p.id === 'v1-b2').campos).toMatchObject({ rapida: true, duracion: null });
});
