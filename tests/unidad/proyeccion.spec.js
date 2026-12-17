// Cómo se acomoda el horario del día.
import { test, expect } from '@playwright/test';
import { proyectar, aMin, aHora } from '../../js/horario/proyeccion.js';

const HOY = '2026-12-04';
const resumen = ({ bloques }) => bloques.map((b) =>
  `${b.item.nombre}|${b.tipo}|${aHora(b.ini)}-${aHora(b.fin)}`);

test('fijas a su hora; sin hora llenan huecos desde ahora', () => {
  const items = [
    { nombre: 'Junta', hora: '10:00', duracion: 60 },
    { nombre: 'A', duracion: 30 },
    { nombre: 'B' }, // 40 min por defecto
    { nombre: 'C', duracion: 20 },
  ];
  const r = proyectar(items, { fecha: HOY, ahora: aMin('9:11') });
  expect(resumen(r)).toEqual([
    'A|hueco|9:15-9:45',
    'Junta|fijo|10:00-11:00',
    'B|hueco|11:00-11:40', // no cabe antes de la junta
    'C|hueco|11:40-12:00',
  ]);
  expect(r.fuera).toEqual([]);
});

test('otro día empieza a las 6:00; ⚡ sin duración = 15 min', () => {
  const r = proyectar([{ nombre: 'X', rapida: true }], { fecha: HOY });
  expect(resumen(r)).toEqual(['X|hueco|6:00-6:15']);
});

test('lo que pasa de medianoche sigue en la madrugada (hasta las 6)', () => {
  const items = [{ nombre: 'Tarde', duracion: 90 },
    { nombre: 'Larguísima', duracion: 6 * 60 }];
  const r = proyectar(items, { fecha: HOY, ahora: aMin('23:00') });
  expect(resumen(r)).toEqual(['Tarde|hueco|23:00-24:30']);
  expect(r.fuera.map((i) => i.nombre)).toEqual(['Larguísima']);
});

test('🚗 traslado: 30 min antes y candado; choque solo con candado', () => {
  const items = [
    { nombre: 'Obra', hora: '12:00', duracion: 60, traslado: true },
    { nombre: 'Llamada', hora: '11:45', duracion: 10 },
    { nombre: 'Correo', hora: '15:00', duracion: 30 },
    { nombre: 'Mensaje', hora: '15:10', duracion: 10 },
  ];
  const r = proyectar(items, { fecha: HOY, ahora: aMin('8:00') });
  const por = (n, t) => r.bloques.find((b) => b.item.nombre === n
    && b.tipo === t);
  expect(aHora(por('Obra', 'traslado').ini)).toBe('11:30');
  expect(por('Obra', 'fijo').candado).toBe(true);
  expect(por('Llamada', 'fijo').choque).toBe(true); // choca con el traslado
  expect(por('Correo', 'fijo').choque).toBe(false); // en paralelo, sin candado
  expect(por('Correo', 'fijo').cols).toBe(2);
});

test('"traslado" en el nombre lleva candado si no se dijo otra cosa', () => {
  const r = proyectar([
    { nombre: 'Traslado a Polanco', hora: '9:00' },
    { nombre: 'Traslado libre', hora: '11:00', candado: false },
  ], { fecha: HOY });
  expect(r.bloques.map((b) => b.candado)).toEqual([true, false]);
});

test('hechas sin hora terminan cuando se palomearon', () => {
  const hechaEn = new Date(2026, 11, 4, 8, 40).getTime();
  const r = proyectar([
    { nombre: 'Ejercicio', hora: '8:00', hecha: true },
    { nombre: 'Vitaminas', rapida: true, hecha: true, hechaEn },
    { nombre: 'Ayer', hecha: true, hechaEn: hechaEn - 86_400_000 },
  ], { fecha: HOY, ahora: aMin('9:00') });
  expect(resumen(r)).toEqual([
    'Ejercicio|fijo|8:00-8:40',
    'Vitaminas|hecha|8:25-8:40',
  ]);
});

test('una fija ya hecha no aparta su lugar', () => {
  const r = proyectar([
    { nombre: 'Junta', hora: '10:00', duracion: 60, hecha: true },
    { nombre: 'A', duracion: 30 },
  ], { fecha: HOY, ahora: aMin('10:00') });
  expect(resumen(r)).toContain('A|hueco|10:00-10:30');
});

test('cronómetro: lo que corre va desde que arrancó; lo empezado se adelanta', () => {
  const ms = (h, m) => new Date(2026, 11, 4, h, m).getTime();
  const r = proyectar([
    { nombre: 'Junta', hora: '12:00', duracion: 60 },
    // Corriendo desde las 9:00, 40 min, lleva 30 → le faltan 10.
    { nombre: 'Correr', duracion: 40, corre: ms(9, 0), trabajado: 30 * 60_000 },
    // Tenía hora 11:00 pero ya se empezó: se acomoda con lo que falta.
    { nombre: 'Planos', hora: '11:00', duracion: 60, trabajado: 20 * 60_000 },
  ], { fecha: HOY, ahora: aMin('9:30') });
  expect(resumen(r)).toEqual([
    'Correr|corriendo|9:00-9:40',
    'Planos|hueco|9:40-10:20',
    'Junta|fijo|12:00-13:00',
  ]);
});

test('💤 descanso no ocupa tiempo en el horario', () => {
  const items = [
    { nombre: 'Comodín', hora: '6:00', duracion: 60, descanso: true },
    { nombre: 'A', duracion: 30 },
  ];
  expect(resumen(proyectar(items, { fecha: HOY }))).toEqual([
    'A|hueco|6:00-6:30',
  ]);
});
