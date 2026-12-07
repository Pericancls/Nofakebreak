// Calendario suscrito: lo que el iPhone ve (robot/calendario.mjs).
import { test, expect } from '@playwright/test';
import { feed, ventana } from '../../js/calendario/feed.js';

const HOY = '2026-12-07'; // lunes
const uids = (t) => [...t.matchAll(/UID:(.+)@nofakebreak/g)].map((m) => m[1]);

test('solo lo que tiene hora y fecha, dentro de la ventana', () => {
  const datos = {
    actividades: [
      { id: 'a', nombre: 'Junta', fecha: HOY, hora: '10:00', duracion: 60 },
      { id: 'b', nombre: 'Sin hora', fecha: HOY },
      { id: 'c', nombre: 'Backlog', fecha: null, hora: '9:00' },
      { id: 'd', nombre: 'Borrada', fecha: HOY, hora: '9:00', borrado: true },
      { id: 'e', nombre: 'Muy lejos', fecha: '2028-01-01', hora: '9:00' },
      { id: 'f', nombre: 'Hecha', fecha: '2026-12-01', hora: '8:00', hecha: true },
    ],
    plantillas: new Map(),
  };
  const t = feed(datos, HOY, 0);
  expect(uids(t).sort()).toEqual(['a', 'f']);
  expect(t).toContain('DTSTART:20261207T100000');
  expect(t).toContain('SUMMARY:✓ Hecha');
  expect(t).toContain('X-WR-CALNAME:Nofakebreak');
  expect(t.startsWith('BEGIN:VCALENDAR')).toBe(true);
  expect(t.endsWith('END:VCALENDAR\r\n')).toBe(true);
  expect(ventana(HOY)).toEqual(['2026-11-07', '2027-04-06']);
});

test('🔁 una por día, con lo movido y lo borrado como en el Planear', () => {
  const plantillas = new Map([['g', {
    id: 'g', nombre: 'Gym', hora: '7:00', duracion: 60, desde: HOY,
    regla: { tipo: 'semana', dias: [1, 3] },
  }], ['s', { id: 's', nombre: 'Sin hora', regla: { tipo: 'semana', dias: [1] } }]]);
  const actividades = [
    // El miércoles se movió al jueves; el lunes siguiente se borró.
    { id: 'g_2026-12-09', rec: 'g', instancia: '2026-12-09', fecha: '2026-12-10' },
    { id: 'g_2026-12-14', rec: 'g', instancia: '2026-12-14', fecha: '2026-12-14',
      borrado: true },
  ];
  const t = feed({ actividades, plantillas }, HOY, 0);
  const gym = uids(t).filter((u) => u.startsWith('g_'));
  expect(gym.slice(0, 3)).toEqual(['g_2026-12-07', 'g_2026-12-09', 'g_2026-12-16']);
  expect(t).toContain('DTSTART:20261210T070000');
  expect(t).not.toContain('g_2026-12-14');
  expect(t).not.toContain('RRULE');
  expect(uids(t).some((u) => u.startsWith('s_'))).toBe(false);
});
