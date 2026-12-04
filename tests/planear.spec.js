// Fase 2: planear (fechas, backlog, deslizar, ⚡, 🔁, pasos).
import { test, expect } from '@playwright/test';
import {
  abrir, agregar, fila, editar, guardarEditor, deslizar, elegirDia,
  enServidor, IPHONE, COMPU,
} from './ayuda.js';
import { hoy, sumarDias, aFecha } from '../js/util/fechas.js';

const HOY = hoy();
const MANANA = sumarDias(HOY, 1);
const PASADO = sumarDias(HOY, 2);

const doc = async (uid, nombre) =>
  (await enServidor(uid)).find((d) => d.nombre === nombre);

test('deslizar: derecha → mañana, izquierda → backlog, deshacer', async ({
  browser,
}) => {
  const errores = [];
  const { page, uid } = await abrir(browser, 'iPhone', 'plan1', errores, IPHONE);

  await agregar(page, 'Llamar proveedor');
  await deslizar(page, 'Llamar proveedor', 150);
  await expect(fila(page, 'Llamar proveedor')).toHaveCount(0);
  await expect(page.locator('#toast')).toContainText('Mañana');
  await expect.poll(() => doc(uid, 'Llamar proveedor'))
    .toMatchObject({ fecha: MANANA, movidas: 1 });

  // En mañana: derecha otra vez → pasado mañana, y deshacer.
  await elegirDia(page, MANANA);
  await deslizar(page, 'Llamar proveedor', 150);
  await expect(fila(page, 'Llamar proveedor')).toHaveCount(0);
  await page.click('#toast .toast-accion');
  await expect(fila(page, 'Llamar proveedor')).toHaveCount(1);
  await expect.poll(() => doc(uid, 'Llamar proveedor'))
    .toMatchObject({ fecha: MANANA, movidas: 1 });

  // Deslizar poquito no hace nada.
  await deslizar(page, 'Llamar proveedor', 40);
  await expect(fila(page, 'Llamar proveedor')).toHaveCount(1);

  // Izquierda → backlog.
  await deslizar(page, 'Llamar proveedor', -150);
  await expect(fila(page, 'Llamar proveedor')).toHaveCount(0);
  await elegirDia(page, 'backlog');
  await expect(fila(page, 'Llamar proveedor')).toHaveCount(1);
  await expect.poll(() => doc(uid, 'Llamar proveedor'))
    .toMatchObject({ fecha: null, movidas: 2 });

  // Lo nuevo en backlog se queda sin fecha.
  await agregar(page, 'Idea para después');
  await expect.poll(() => doc(uid, 'Idea para después'))
    .toMatchObject({ fecha: null });

  expect(errores).toEqual([]);
});

test('tarea rápida ⚡ se palomea y pasos se guardan', async ({ browser }) => {
  const errores = [];
  const { page, uid } = await abrir(browser, 'iPhone', 'plan2', errores, IPHONE);

  await page.click('#btn-rapida');
  await agregar(page, 'Pagar luz');
  await expect(page.locator('#btn-rapida')).toHaveAttribute('aria-pressed', 'false');
  await fila(page, 'Pagar luz').locator('.palomita').check();
  await expect(fila(page, 'Pagar luz')).toHaveClass(/hecha/);
  await expect.poll(() => doc(uid, 'Pagar luz')).toMatchObject({ hecha: true });

  await agregar(page, 'Cotizar cocina');
  await editar(page, 'Cotizar cocina');
  await page.click('#ed-agregar-paso');
  await page.keyboard.type('Abrir el plano');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Medir la pared');
  await page.fill('#ed-duracion', '45');
  await guardarEditor(page);
  await expect(fila(page, 'Cotizar cocina').locator('.meta span'))
    .toHaveText('45 min · 2 pasos');
  // Hechas al final.
  await expect(page.locator('#lista .fila').last()).toHaveClass(/hecha/);

  expect(errores).toEqual([]);
});

test('repetir 🔁: se ve en sus días y se edita en todas', async ({
  browser,
}) => {
  const errores = [];
  const { page, uid } = await abrir(browser, 'Compu', 'plan3', errores, COMPU);
  const diaManana = aFecha(MANANA).getDay();

  await agregar(page, 'Gym');
  await editar(page, 'Gym');
  await page.selectOption('#ed-repetir', 'semana');
  // Ya viene marcado el día de hoy; se agrega el de mañana.
  await page.click(`#ed-semana [data-dia="${diaManana}"]`);
  await guardarEditor(page);
  await expect(fila(page, 'Gym').locator('.meta')).toContainText('🔁');

  await elegirDia(page, MANANA);
  await expect(fila(page, 'Gym')).toHaveCount(1);
  await elegirDia(page, PASADO);
  await expect(fila(page, 'Gym')).toHaveCount(0);

  // Cambiar el nombre desde mañana lo cambia también hoy.
  await elegirDia(page, MANANA);
  await editar(page, 'Gym');
  await expect(page.locator('#ed-nota-rec')).toBeVisible();
  await page.fill('#ed-nombre', 'Gym pesas');
  await guardarEditor(page);
  await expect(fila(page, 'Gym pesas')).toHaveCount(1);
  await elegirDia(page, HOY);
  await expect(fila(page, 'Gym pesas')).toHaveCount(1);

  // Borrar solo la de mañana.
  await elegirDia(page, MANANA);
  await editar(page, 'Gym pesas');
  await page.click('#ed-borrar');
  await expect(fila(page, 'Gym pesas')).toHaveCount(0);
  await elegirDia(page, HOY);
  await expect(fila(page, 'Gym pesas')).toHaveCount(1);

  const [plantilla] = await enServidor(uid, 'recurrentes');
  expect(plantilla).toMatchObject({ nombre: 'Gym pesas', borrado: false });
  expect(errores).toEqual([]);
});
