// Orden de la lista: como el día, y reordenar a mano.
import { test, expect } from '@playwright/test';
import { comoElDia, nuevoOrden } from '../../js/plan/orden.js';

const F = '2026-12-07';
const nombres = (items) => items.map((i) => i.nombre);
const it = (nombre, extra = {}) => ({ id: nombre, nombre, fecha: F, ...extra });

test('como el día: las de hora en su hora, las demás en los huecos', () => {
  const items = [
    it('A', { orden: 1, duracion: 60 }), // 6:00–7:00
    it('B', { orden: 2, duracion: 60 }), // 7:00–8:00
    it('Cita', { orden: 3, hora: '06:30', duracion: 30 }),
    it('Junta', { orden: 4, hora: '12:00' }),
    it('Hecha', { orden: 0, hecha: true }),
  ];
  // A no cabe antes de la cita (6:30): va después (7:00) y B a las 8.
  expect(nombres(comoElDia(items, F)))
    .toEqual(['Cita', 'A', 'B', 'Junta', 'Hecha']);
  // Hoy a las 13:00: lo sin hora empieza ahora (después de las de hora).
  expect(nombres(comoElDia(items, F, 13 * 60)))
    .toEqual(['Cita', 'Junta', 'A', 'B', 'Hecha']);
});

test('nuevo orden: entre sus vecinas flotantes (las de hora no cuentan)', () => {
  const A = it('A', { orden: 10 });
  const B = it('B', { orden: 20 });
  const H = it('H', { orden: 5, hora: '09:00' });
  const C = it('C', { orden: 30 });
  // C arriba de todo.
  expect(nuevoOrden(C, [A, H, B], 0)).toEqual(new Map([['C', 10 - 1000]]));
  // C entre A y B (aunque H esté en medio).
  expect(nuevoOrden(C, [A, H, B], 2)).toEqual(new Map([['C', 15]]));
  expect(nuevoOrden(C, [A, H, B], 1)).toEqual(new Map([['C', 15]]));
  // Al final.
  expect(nuevoOrden(A, [B, C], 2)).toEqual(new Map([['A', 1030]]));
  // Sola: nada que cambiar.
  expect(nuevoOrden(A, [H], 0)).toEqual(new Map());
});

test('nuevo orden: con empate se renumeran', () => {
  const A = it('A', { orden: 7 });
  const B = it('B', { orden: 7 });
  const C = it('C', { orden: 9 });
  expect(nuevoOrden(C, [A, B], 1)).toEqual(new Map([
    ['A', 7], ['C', 1007], ['B', 2007],
  ]));
});
