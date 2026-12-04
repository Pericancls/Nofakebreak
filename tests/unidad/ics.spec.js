// "Agregar al Calendario": .ics con alarma; recurrentes con RRULE.
import { test, expect } from '@playwright/test';
import { ics, rrule } from '../../js/calendario/ics.js';

test('.ics con hora, duración y alarma 30 min antes', () => {
  const t = ics({ id: 'x', nombre: 'Junta, PICUM', fecha: '2026-12-04',
    hora: '10:00', duracion: 90 }, 0);
  expect(t).toContain('DTSTART:20261204T100000');
  expect(t).toContain('DTEND:20261204T113000');
  expect(t).toContain(String.raw`SUMMARY:Junta\, PICUM`);
  expect(t).toContain('TRIGGER:-PT30M');
  expect(t).not.toContain('RRULE');
  expect(ics({ id: 'y', nombre: 'Sin hora', fecha: '2026-12-04' })).toBeNull();
});

test('🚗 avisa antes de salir; 🔁 con RRULE sin UNTIL', () => {
  const t = ics({ id: 'r_2026-12-07', rec: 'r', nombre: 'Obra', traslado: true,
    fecha: '2026-12-07', hora: '9:00', regla: { tipo: 'semana', dias: [1, 3] } }, 0);
  expect(t).toContain('TRIGGER:-PT60M');
  expect(t).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,WE');
  expect(t).not.toContain('UNTIL');
  expect(rrule({ tipo: 'mes', dia: 31 })).toBe('FREQ=MONTHLY;BYMONTHDAY=-1');
  expect(rrule({ tipo: 'nesimo', n: -1, dia: 5 })).toBe('FREQ=MONTHLY;BYDAY=-1FR');
});
