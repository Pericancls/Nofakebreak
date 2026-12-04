// Qué avisos manda el robot.
import { test, expect } from '@playwright/test';
import { cuales } from '../../js/avisos/cuales.js';

const FECHA = '2026-12-04'; // viernes
const a = (h, m) => new Date(2026, 11, 4, h, m);
const datos = (actividades, bloques = []) => ({
  actividades: actividades.map((x, i) => ({ fecha: FECHA, orden: i, ...x })),
  plantillas: new Map(), bloques,
});

test('30 min antes de lo que tiene hora (🚗: antes de salir)', () => {
  const d = datos([
    { id: 'j', nombre: 'Junta', hora: '10:00' },
    { id: 'o', nombre: 'Obra', hora: '11:00', traslado: true },
    { id: 'h', nombre: 'Hecha', hora: '10:00', hecha: true },
  ]);
  const deHora = (x) => x.id.startsWith('hora');
  const r = cuales(d, new Set(), a(9, 32)).filter(deHora);
  expect(r.map((x) => x.titulo)).toEqual(['Junta · en 28 min']);
  const r2 = cuales(d, new Set(), a(10, 2));
  expect(r2.map((x) => x.titulo)).toContain('🚗 Sal en 28 min: Obra');
  // Ya enviado: no se repite.
  expect(cuales(d, new Set([r[0].id]), a(9, 40))
    .filter((x) => x.id.startsWith('hora'))).toEqual([]);
});

test('rato sin nada corriendo: lun–sáb 6:00–22:30, 1 por hora', () => {
  const fin = a(9, 0).getTime();
  const b = [{ id: 'b', inicio: a(8, 0).getTime(), fin }];
  const d = datos([{ id: 'x', nombre: 'Cotizar' }], b);
  expect(cuales(d, new Set(), a(9, 30))).toEqual([]);
  const r = cuales(d, new Set(), a(9, 50));
  expect(r[0].titulo).toBe('50 min sin nada corriendo');
  expect(r[0].cuerpo).toBe('¿Le sigues? Cotizar');
  expect(r[0].id).toBe(`nada_${FECHA}_9`);
  // Corriendo algo: nada.
  const corre = [...b, { id: 'c', inicio: a(9, 40).getTime(), fin: null }];
  expect(cuales(datos([], corre), new Set(), a(9, 50))).toEqual([]);
  // Fuera de horario o domingo: nada.
  expect(cuales(d, new Set(), a(23, 0))).toEqual([]);
  expect(cuales(datos([]), new Set(), new Date(2026, 11, 6, 12, 0))).toEqual([]);
  // Con algo de hora en curso tampoco.
  const junta = datos([{ id: 'j', nombre: 'Junta', hora: '9:30', duracion: 60 }], b);
  expect(cuales(junta, new Set(), a(9, 50)).filter((x) => x.id.startsWith('nada')))
    .toEqual([]);
});
