// 📅 Agendadas: lo pendiente de hoy en adelante, en orden de tiempo.
import { test, expect } from '@playwright/test';
import { agendadas } from '../../js/plan/agendadas.js';

const HOY = '2026-12-07'; // lunes
const ver = (d) => agendadas(d, HOY, 8 * 60)
  .map((i) => `${i.nombre} ${i.fecha.slice(8)}`);
const datos = (actividades, plantillas = []) => ({
  actividades, plantillas: new Map(plantillas.map((t) => [t.id, t])),
});
const gym = {
  id: 'gym', nombre: 'Gym', regla: { tipo: 'semana', dias: [1, 3] },
  desde: HOY, hora: '07:00', orden: 5,
};

test('por fecha y hora; sin backlog, pasadas ni hechas', () => {
  const d = datos([
    { id: '1', nombre: 'Lejos', fecha: '2027-01-15', orden: 1 },
    { id: '2', nombre: 'Tarde', fecha: HOY, hora: '18:00', orden: 1 },
    { id: '3', nombre: 'Temprano', fecha: HOY, hora: '09:00', orden: 9 },
    { id: '4', nombre: 'Backlog', fecha: null, orden: 1 },
    { id: '5', nombre: 'Ayer', fecha: '2026-12-06', orden: 1 },
    { id: '6', nombre: 'Hecha', fecha: HOY, hecha: true, orden: 1 },
    { id: '7', nombre: 'Borrada', fecha: HOY, borrado: true, orden: 1 },
    { id: '8', nombre: 'Martes', fecha: '2026-12-08', orden: 1 },
  ]);
  expect(ver(d)).toEqual(['Temprano 07', 'Tarde 07', 'Martes 08', 'Lejos 15']);
});

test('de una 🔁 solo la siguiente', () => {
  expect(ver(datos([], [gym]))).toEqual(['Gym 07']);
  const hecha = {
    id: `gym_${HOY}`, rec: 'gym', instancia: HOY, fecha: HOY, hecha: true,
  };
  expect(ver(datos([hecha], [gym]))).toEqual(['Gym 09']);
  expect(ver(datos([], [{ ...gym, borrado: true }]))).toEqual([]);
  expect(ver(datos([], [{ ...gym, desde: '2026-12-08' }])))
    .toEqual(['Gym 09']);
});
