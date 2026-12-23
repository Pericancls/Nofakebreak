// Dejar picado "Agregar" 5 s: abre el editor antes de crearla.
import { test, expect } from '@playwright/test';
import {
  abrir, fila, guardarEditor, elegirDia, enServidor, IPHONE, COMPU, IPAD,
} from './ayuda.js';
import { hoy } from '../js/util/fechas.js';

const editor = (page) => page.locator('#editor');

async function picar(page, form, ms) {
  const c = await page.locator(`${form} .primario`).boundingBox();
  await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(ms);
}

test('Agregar picado 5 s abre el editor y guarda el detalle', async ({
  browser,
}) => {
  const errores = [];
  const { page, uid } = await abrir(browser, 'iPhone', 'pic1', errores, IPHONE);
  await page.fill('#txt-nueva', 'Cotizar cocina');
  await picar(page, '#form-nueva', 5300);
  await expect(editor(page)).toBeVisible();
  await page.mouse.up();
  await page.waitForTimeout(500);
  await expect(editor(page)).toBeVisible();
  await expect(page.locator('#ed-nombre')).toHaveValue('Cotizar cocina');
  await expect(page.locator('#ed-borrar')).toBeHidden();
  await expect(page.locator('#ed-fecha')).toHaveValue(hoy());

  // Cancelar no crea nada y deja lo escrito.
  await page.click('#ed-cancelar');
  await expect(fila(page, 'Cotizar cocina')).toHaveCount(0);
  await expect(page.locator('#txt-nueva')).toHaveValue('Cotizar cocina');

  await picar(page, '#form-nueva', 5300);
  await page.mouse.up();
  await page.waitForTimeout(500);
  // Sin categoría no se guarda.
  await page.click('#ed-form button[type=submit]');
  await expect(editor(page)).toBeVisible();
  await page.click('#ed-categorias [data-cat="Otros"]');
  await page.fill('#ed-hora', '10:30');
  await page.fill('#ed-duracion', '45');
  await guardarEditor(page);
  await expect(fila(page, 'Cotizar cocina')).toHaveCount(1);
  await expect(page.locator('#txt-nueva')).toHaveValue('');
  await expect.poll(() => enServidor(uid)).toHaveLength(1);
  expect((await enServidor(uid))[0]).toMatchObject({
    nombre: 'Cotizar cocina', fecha: hoy(), movidas: 0,
  });
  await fila(page, 'Cotizar cocina').locator('.frente').click();
  await expect(page.locator('#ed-hora')).toHaveValue('10:30');
  await expect(page.locator('#ed-duracion')).toHaveValue('45');
  await expect(page.locator('#ed-borrar')).toBeVisible();
  await page.click('#ed-cancelar');

  // En Backlog: sin fecha, y con repetir se crea una sola.
  await elegirDia(page, 'backlog');
  await picar(page, '#form-nueva', 5300);
  await page.mouse.up();
  await page.waitForTimeout(500);
  await expect(page.locator('#ed-fecha')).toHaveValue('');
  await page.fill('#ed-nombre', 'Pagar renta');
  await page.click('#ed-categorias [data-cat="Otros"]');
  await page.selectOption('#ed-repetir', 'mes');
  await guardarEditor(page);
  await elegirDia(page, hoy());
  await expect(fila(page, 'Pagar renta')).toHaveCount(1);
  expect(errores).toEqual([]);
});

test('soltar antes de 5 s agrega normal; + del backlog en compu', async ({
  browser,
}) => {
  const errores = [];
  const { page, uid } = await abrir(browser, 'compu', 'pic2', errores, COMPU);
  await page.fill('#txt-nueva', 'Normal');
  await page.click('#cats-nueva [data-cat="Otros"]');
  await picar(page, '#form-nueva', 1500);
  await page.mouse.up();
  await expect(fila(page, 'Normal')).toHaveCount(1);
  await expect(editor(page)).toBeHidden();

  await page.fill('#txt-lado', 'Idea');
  await page.click('#cats-lado [data-cat="Otros"]');
  await picar(page, '#form-lado', 5300);
  await page.mouse.up();
  await page.waitForTimeout(500);
  await expect(page.locator('#ed-nombre')).toHaveValue('Idea');
  await guardarEditor(page);
  await expect(page.locator('#lista-lado li[data-nombre="Idea"]'))
    .toHaveCount(1);
  await expect.poll(async () => (await enServidor(uid))
    .find((d) => d.nombre === 'Idea')).toMatchObject({ fecha: null });
  expect(errores).toEqual([]);
});

test('con el dedo (iPad) también abre y no agrega al soltar', async ({
  browser,
}) => {
  const errores = [];
  const { ctx, page } = await abrir(browser, 'iPad', 'pic3', errores, IPAD);
  await page.fill('#txt-nueva', 'Con dedo');
  await page.click('#cats-nueva [data-cat="Otros"]');
  const c = await page.locator('#form-nueva .primario').boundingBox();
  const cdp = await ctx.newCDPSession(page);
  const p = { x: c.x + c.width / 2, y: c.y + c.height / 2 };
  await cdp.send('Input.dispatchTouchEvent',
    { type: 'touchStart', touchPoints: [p] });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: 'test-results/picado.png' });
  await page.waitForTimeout(2900);
  await cdp.send('Input.dispatchTouchEvent',
    { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(500);
  await expect(editor(page)).toBeVisible();
  await expect(fila(page, 'Con dedo')).toHaveCount(0);
  await guardarEditor(page);
  await expect(fila(page, 'Con dedo')).toHaveCount(1);
  expect(errores).toEqual([]);
});
