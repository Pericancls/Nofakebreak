// Cómo se arman las listas del día, backlog y atrasadas.
import { test, expect } from '@playwright/test';
import { delDia, backlog, atrasadas } from '../../js/plan/listas.js';

const HOY = '2026-12-07'; // lunes
const nombres = (items) => items.map((i) => i.nombre);

function datos(actividades, plantillas = []) {
  return {
    actividades,
    plantillas: new Map(plantillas.map((t) => [t.id, t])),
  };
}

const gym = {
  id: 'gym', nombre: 'Gym', regla: { tipo: 'semana', dias: [1, 3] },
  desde: HOY, orden: 5,
};

test('día: suyas + repeticiones virtuales, hechas al final', () => {
  const d = datos([
    { id: 'a', nombre: 'A', fecha: HOY, orden: 1, hecha: true },
    { id: 'b', nombre: 'B', fecha: HOY, orden: 9 },
    { id: 'c', nombre: 'C', fecha: HOY, orden: 2, borrado: true },
  ], [gym]);
  const lista = delDia(HOY, d, HOY);
  expect(nombres(lista)).toEqual(['Gym', 'B', 'A']);
  expect(lista[0]).toMatchObject({ virtual: true, id: `gym_${HOY}` });
  expect(nombres(delDia('2026-12-08', d, HOY))).toEqual([]);
});

test('repetición tocada: no se duplica y usa datos de la plantilla', () => {
  const d = datos([{
    id: `gym_${HOY}`, rec: 'gym', instancia: HOY, fecha: '2026-12-08',
    nombre: 'viejo', orden: 5,
  }], [gym]);
  expect(nombres(delDia(HOY, d, HOY))).toEqual([]);
  const martes = delDia('2026-12-08', d, HOY);
  expect(nombres(martes)).toEqual(['Gym']);
  expect(martes[0].virtual).toBeUndefined();
});

test('repetición borrada solo ese día, o la serie completa', () => {
  const solo = datos([{
    id: `gym_${HOY}`, rec: 'gym', instancia: HOY, fecha: HOY, borrado: true,
  }], [gym]);
  expect(nombres(delDia(HOY, solo, HOY))).toEqual([]);
  expect(nombres(delDia('2026-12-09', solo, HOY))).toEqual(['Gym']);
  const serie = datos([], [{ ...gym, borrado: true }]);
  expect(nombres(delDia('2026-12-09', serie, HOY))).toEqual([]);
});

test('no se proyectan repeticiones al pasado ni antes de "desde"', () => {
  const d = datos([], [{ ...gym, desde: '2026-12-09' }]);
  expect(nombres(delDia('2026-11-30', d, HOY))).toEqual([]);
  expect(nombres(delDia(HOY, d, HOY))).toEqual([]);
  expect(nombres(delDia('2026-12-09', d, HOY))).toEqual(['Gym']);
});

test('backlog y atrasadas', () => {
  const d = datos([
    { id: '1', nombre: 'Sin fecha', fecha: null, orden: 1 },
    { id: '2', nombre: 'Hecha sin fecha', fecha: null, hecha: true },
    { id: '3', nombre: 'Ayer', fecha: '2026-12-06', orden: 1 },
    { id: '4', nombre: 'Ayer hecha', fecha: '2026-12-06', hecha: true },
    { id: '5', nombre: 'Hoy', fecha: HOY, orden: 1 },
  ]);
  expect(nombres(backlog(d))).toEqual(['Sin fecha']);
  // ★ (para esta semana) primero.
  const e = datos([
    { id: '1', nombre: 'Uno', fecha: null, orden: 1 },
    { id: '2', nombre: 'Dos', fecha: null, orden: 2, estrella: true },
    { id: '3', nombre: 'Tres', fecha: null, orden: 3 },
  ]);
  expect(nombres(backlog(e))).toEqual(['Dos', 'Uno', 'Tres']);
  expect(nombres(atrasadas(d, HOY))).toEqual(['Ayer']);
});

test('backlog por categoría: orden fijo aunque se muevan', async () => {
  const { porCategoria } = await import('../../js/plan/listas.js');
  const d = datos([
    { id: 'a', nombre: 'Anillos', categoria: 'Boda', creado: 1, fecha: HOY },
    { id: 'o', nombre: 'Varios', categoria: 'Otros', creado: 0 },
    { id: 'b', nombre: 'Iván', categoria: 'PICUM', creado: 2 },
    { id: 'c', nombre: 'Suelta', creado: 3 },
    { id: 'd', nombre: 'Confesarse', categoria: 'Boda', creado: 4 },
  ]);
  const enBacklog = d.actividades.filter((a) => !a.fecha);
  // "Otros" y "Sin categoría" al final aunque sean más viejas.
  expect(porCategoria(enBacklog, d).map((g) => g.categoria))
    .toEqual(['Boda', 'PICUM', 'Otros', 'Sin categoría']);
});

test('💤 descanso: va al final y no queda atrasada', () => {
  const d = datos([
    { id: '1', nombre: 'Comodín', fecha: HOY, orden: 1, descanso: true },
    { id: '2', nombre: 'Trabajo', fecha: HOY, orden: 2 },
    { id: '3', nombre: 'Ayer descanso', fecha: '2026-12-06', descanso: true },
  ]);
  expect(nombres(delDia(HOY, d, HOY))).toEqual(['Trabajo', 'Comodín']);
  expect(nombres(atrasadas(d, HOY))).toEqual([]);
});
