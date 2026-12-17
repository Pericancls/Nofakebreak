// Acomodar horas desde la lista: ↺ reset y soltar en un lugar.
import { test, expect } from '@playwright/test';
import { paraReset, alSoltar, RESET } from '../../js/plan/acomodar.js';
import { aMin, aHora } from '../../js/horario/proyeccion.js';

const HOY = '2026-12-17';
const res = (r) => r.map((c) => `${c.item.nombre}|${aHora(c.hora)}`);

test('↺ reset: las pendientes sin 🔒 ni 🔁, en orden', () => {
  const items = [
    { id: 'a', nombre: 'A', hora: '15:00', duracion: 90 },
    { id: 'gym', nombre: 'CrossFit', hora: '10:00', candado: true },
    { id: 'b', nombre: 'B' },
    { id: 'r', nombre: 'Comodín', rec: 'plan-r2' },
    { id: 'c', nombre: 'C', duracion: 10 },
    { id: 'd', nombre: 'D', duracion: 10 },
    { id: 'h', nombre: 'Hecha', hecha: true },
  ];
  expect(paraReset(items).map((i) => i.nombre)).toEqual(['A', 'B', 'C', 'D']);
  expect(RESET).toBe(30);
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
  // Hasta arriba (arriba del CrossFit 🔒): termina cuando él empieza.
  expect(res(alSoltar(x, lista, 0, { fecha: HOY }))).toEqual(['X|6:15']);
  // Hoy no empieza antes de ahora.
  expect(res(alSoltar(x, lista, 1, { fecha: HOY, ahora: aMin('10:02') })))
    .toEqual(['X|10:05', 'A|10:50', 'B|11:20']);
  // Una sin hora también toma la hora que le toca.
  expect(res(alSoltar({ id: 'n', nombre: 'N' }, lista, 5, { fecha: HOY })))
    .toEqual(['N|12:30']);
});
