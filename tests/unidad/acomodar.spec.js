// Acomodar horas desde la lista: ↺ reacomodar y soltar en un lugar.
import { test, expect } from '@playwright/test';
import { reacomodar, alSoltar, RESET } from '../../js/plan/acomodar.js';
import { aMin, aHora } from '../../js/horario/proyeccion.js';

const HOY = '2026-12-17';
const res = (r) => r.map((c) => `${c.item.nombre}|${aHora(c.hora)}`);

test('↺ reacomodar: 30 min en orden desde ahora, brincando el 🔒', () => {
  const items = [
    { id: 'a', nombre: 'A', hora: '15:00', duracion: 90 },
    { id: 'gym', nombre: 'CrossFit', hora: '10:00', duracion: 60,
      candado: true },
    { id: 'b', nombre: 'B' },
    { id: 'c', nombre: 'C', duracion: 10 },
    { id: 'h', nombre: 'Hecha', hecha: true },
  ];
  const r = reacomodar(items, { fecha: HOY, ahora: aMin('9:12') });
  // B no cabe antes del CrossFit (10:00): va después.
  expect(res(r)).toEqual(['A|9:15', 'B|11:00', 'C|11:30']);
  expect(r.every((c) => c.duracion === RESET)).toBe(true);
  // Otro día empieza a las 6:00.
  expect(res(reacomodar(items, { fecha: HOY }))[0]).toBe('A|6:00');
  // De noche se pasa de medianoche (≥ 24:00 = sin hora).
  const noche = reacomodar(items, { fecha: HOY, ahora: aMin('23:20') });
  expect(res(noche)).toEqual(['A|23:20', 'B|23:50', 'C|24:20']);
});

test('soltar: empieza donde termina la de arriba y recorre las de abajo', () => {
  const lista = [
    { id: 'gym', nombre: 'CrossFit', hora: '07:00', duracion: 60,
      candado: true },
    { id: 'a', nombre: 'A', hora: '08:00', duracion: 30 },
    { id: 'b', nombre: 'B', hora: '08:30', duracion: 30 },
    { id: 'lock', nombre: 'Cita', hora: '09:00', duracion: 30,
      candado: true },
    { id: 'c', nombre: 'C', hora: '12:00', duracion: 30 },
  ];
  const x = { id: 'x', nombre: 'X', hora: '18:00', duracion: 45 };
  // Abajo del CrossFit: 8:00. A y B se recorren brincando la 🔒 (que
  // no se mueve); C ya no se encima y se queda.
  const r = alSoltar(x, lista, 1, { fecha: HOY });
  expect(res(r)).toEqual(['X|8:00', 'A|9:30', 'B|10:00']);
  // Hasta arriba: donde empezaba la primera.
  expect(res(alSoltar(x, lista, 0, { fecha: HOY }))[0]).toBe('X|7:00');
  // Hoy no empieza antes de ahora.
  expect(res(alSoltar(x, lista, 1, { fecha: HOY, ahora: aMin('10:02') })))
    .toEqual(['X|10:05', 'A|10:50', 'B|11:20']);
  // Una sin hora también toma la hora que le toca.
  expect(res(alSoltar({ id: 'n', nombre: 'N' }, lista, 5, { fecha: HOY })))
    .toEqual(['N|12:30']);
});
