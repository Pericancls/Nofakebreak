// Fase 4: cronómetro (bloques, +mm:ss, rápidos, 2 a la vez, pasos,
// recuperar en otro dispositivo).
import { test, expect } from '@playwright/test';
import {
  abrir, agregar, fila, editar, guardarEditor, bloquesEnServidor,
  IPHONE, COMPU, VERSION,
} from './ayuda.js';

const corre = (page, nombre) =>
  page.locator(`#corriendo .corre[data-nombre="${nombre}"]`);

async function conDuracion(page, nombre, min, pasos = []) {
  await agregar(page, nombre);
  await editar(page, nombre);
  await page.fill('#ed-duracion', String(min));
  for (const p of pasos) {
    await page.click('#ed-agregar-paso');
    await page.keyboard.type(p);
  }
  await guardarEditor(page);
}

test('▶ pausa, seguir y terminar; pasos antes de empezar', async ({ browser }) => {
  const errores = [];
  const { page, uid } = await abrir(browser, 'iPhone', 'cro1', errores, IPHONE);

  await conDuracion(page, 'Cotizar', 30);
  await fila(page, 'Cotizar').locator('button.play').click();
  await expect(corre(page, 'Cotizar').locator('.tiempo')).toHaveText(/^(30:00|29:5\d)$/);
  await expect(fila(page, 'Cotizar').locator('.play')).toHaveText('● Corriendo');

  // Pausa: corta el bloque; la fila ofrece seguir.
  await corre(page, 'Cotizar').locator('.pausa').click();
  await expect(page.locator('#corriendo')).toBeHidden();
  await expect(fila(page, 'Cotizar').locator('button.play')).toHaveText(/Seguir/);
  await fila(page, 'Cotizar').locator('button.play').click();
  await expect(corre(page, 'Cotizar')).toHaveCount(1);

  // Terminar: se detiene y queda hecha.
  await corre(page, 'Cotizar').locator('.terminar').click();
  await expect(page.locator('#corriendo')).toBeHidden();
  await expect(fila(page, 'Cotizar')).toHaveClass(/hecha/);
  await expect.poll(async () => (await bloquesEnServidor(uid))
    .map((b) => b.abierto)).toEqual([false, false]);

  // Con pasos: primero se ven para decirlos en voz alta.
  await conDuracion(page, 'Mueble', 60, ['Cortar tablas', 'Lijar']);
  await fila(page, 'Mueble').locator('button.play').click();
  await expect(page.locator('#pasos')).toBeVisible();
  await expect(page.locator('#pasos-lista li')).toHaveText(['Cortar tablas', 'Lijar']);
  await page.click('#pasos-form button[type=submit]');
  await expect(corre(page, 'Mueble')).toHaveCount(1);

  // Palomear en la lista también lo detiene.
  await fila(page, 'Mueble').locator('.palomita').check();
  await expect(page.locator('#corriendo')).toBeHidden();
  expect(errores).toEqual([]);
});

test('al pasarse sigue con +mm:ss en rojo; máximo 2 a la vez', async ({
  browser,
}) => {
  const errores = [];
  const { page } = await abrir(browser, 'Compu', 'cro2', errores, COMPU);
  await conDuracion(page, 'Llamar', 1);
  // Un bloque que empezó hace 2 min (como si la app se hubiera cerrado).
  const id = await fila(page, 'Llamar').getAttribute('data-id');
  await page.evaluate(async ({ v, id }) => {
    const { guardar } = await import(`/js/nucleo/datos.js?v=${v}`);
    guardar('bloques', 'viejo', {
      actividad: id, nombre: 'Llamar', fecha: null,
      inicio: Date.now() - 125_000, fin: null,
    });
  }, { v: VERSION, id });
  const tiempo = corre(page, 'Llamar').locator('.tiempo');
  await expect(tiempo).toHaveText(/^\+01:0\d$/);
  await expect(tiempo).toHaveClass(/extra/);

  await agregar(page, 'Dos');
  await agregar(page, 'Tres');
  await fila(page, 'Dos').locator('button.play').click();
  await expect(corre(page, 'Dos')).toHaveCount(1);
  await fila(page, 'Tres').locator('button.play').click();
  await expect(page.locator('#toast')).toContainText('Ya van 2');
  await expect(page.locator('#corriendo .corre')).toHaveCount(2);
  expect(errores).toEqual([]);
});

test('botones rápidos: arrancan y se editan; otro dispositivo lo ve', async ({
  browser,
}) => {
  const errores = [];
  const { page: iphone } = await abrir(browser, 'iPhone', 'cro3', errores, IPHONE);
  const rapidos = iphone.locator('#rapidos .rapido:not(.editar)');
  await expect(rapidos).toHaveText(
    ['▶ Bañarme 30′', '▶ Comida 45′', '▶ Ejercicio 60′', '▶ Descanso 15′']);
  await iphone.click('#rapidos [data-id="rapido-descanso"]');
  await expect(corre(iphone, 'Descanso')).toHaveCount(1);
  await expect(fila(iphone, 'Descanso')).toHaveCount(1);

  // La compu (misma cuenta) ve lo que corre y lo puede pausar.
  const { page: compu } = await abrir(browser, 'Compu', 'cro3', errores, COMPU);
  await expect(corre(compu, 'Descanso')).toHaveCount(1);
  await corre(compu, 'Descanso').locator('.pausa').click();
  await expect(iphone.locator('#corriendo')).toBeHidden();

  // Editar: quitar Comida y agregar Leer 20.
  await iphone.click('#rapidos .editar');
  const comida = iphone.locator('#rap-lista li').nth(1);
  await expect(comida.locator('.rap-nombre')).toHaveValue('Comida');
  await comida.locator('.quitar').click();
  await iphone.click('#rap-agregar');
  await iphone.locator('#rap-lista li:last-child .rap-nombre').fill('Leer');
  await iphone.locator('#rap-lista li:last-child .rap-dur').fill('20');
  await iphone.click('#rap-form button[type=submit]');
  await expect(rapidos).toHaveText(
    ['▶ Bañarme 30′', '▶ Ejercicio 60′', '▶ Descanso 15′', '▶ Leer 20′']);
  await expect(compu.locator('#rapidos .rapido:not(.editar)')).toHaveText(
    ['▶ Bañarme 30′', '▶ Ejercicio 60′', '▶ Descanso 15′', '▶ Leer 20′']);
  expect(errores).toEqual([]);
});
