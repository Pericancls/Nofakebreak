// 🎯 Objetivos de la semana (fijos arriba) + 🏃 contador de ejercicio,
// y la precarga del plan del 10 dic.
import { test, expect } from '@playwright/test';
import {
  abrir, agregar, fila, editar, guardarEditor, enServidor, IPHONE, COMPU,
  IPAD, ponerCategoria,
} from './ayuda.js';
import { hoy } from '../js/util/fechas.js';
import { semilla } from '../js/semillas/dic-10.js';
import { faltan } from '../js/semillas/faltan.js';
import { semana } from '../js/medir/calculo.js';

const DOMINGO = new Date().getDay() === 0;

test('objetivos: se editan, se ven arriba y el ejercicio cuenta', async ({
  browser,
}) => {
  const errores = [];
  const { page } = await abrir(browser, 'iPhone', 'obj1', errores, IPHONE);
  const franja = page.locator('#objetivos');
  await expect(franja).toBeVisible();
  await expect(page.locator('#obj-vacio')).toBeVisible();
  await expect(page.locator('#obj-cuenta')).toHaveText('0/5');
  await expect(page.locator('#obj-puntos span')).toHaveCount(5);

  await franja.click();
  await expect(page.locator('#obj-editor')).toBeVisible();
  await page.fill('#obj-1', 'Enviar cotización');
  await page.fill('#obj-2', 'Llamar al prospecto');
  await page.fill('#obj-3', 'Ejercicio');
  await page.fill('#obj-meta', '4');
  await page.click('#obj-form button[type=submit]');
  await expect(page.locator('#obj-editor')).toBeHidden();
  if (DOMINGO) {
    // El domingo se guardan para la semana que viene.
    await expect(page.locator('#toast')).toContainText('semana que viene');
  } else {
    await expect(page.locator('#obj-lista li')).toHaveText([
      'Enviar cotización', 'Llamar al prospecto', 'Ejercicio']);
    await expect(page.locator('#obj-cuenta')).toHaveText('0/4');
  }

  // Una actividad de la categoría "Ejercicio" palomeada cuenta el día.
  await agregar(page, 'Correr');
  await editar(page, 'Correr');
  await ponerCategoria(page, 'Ejercicio');
  await guardarEditor(page);
  await fila(page, 'Correr').locator('.palomita').check();
  await expect(franja).toHaveAttribute('data-hechos', '1');
  await expect(page.locator('#obj-puntos span.si')).toHaveCount(1);

  // Se queda arriba al recorrer la página.
  await expect(franja).toHaveCSS('position', 'sticky');
  await expect(franja).toHaveCSS('top', '0px');
  expect(errores).toEqual([]);
});

test('💤 descanso: se tacha en azul, cuenta arriba y solo 2 a la semana',
  async ({ browser }) => {
    const errores = [];
    const { page } = await abrir(browser, 'iPhone', 'descanso', errores,
      IPHONE);
    const dias = semana(hoy()).slice(0, 3);
    const ir = (d) => page.fill('#otra-fecha', d);
    const caja = (n) => fila(page, n).locator('.caja-descanso');
    for (const [k, d] of dias.entries()) {
      await ir(d);
      await agregar(page, `Ejercicio ${k + 1}`);
    }
    // Lo que no es de ejercicio no lleva 💤.
    await agregar(page, 'Comprar pan');
    await expect(caja('Comprar pan')).toHaveCount(0);

    for (const [k, d] of dias.slice(0, 2).entries()) {
      await ir(d);
      const n = `Ejercicio ${k + 1}`;
      await caja(n).click();
      await expect(caja(n)).toHaveAttribute('aria-checked', 'true');
      await expect(fila(page, n)).toHaveClass(/descanso/);
      await expect(fila(page, n).locator('.nombre'))
        .toHaveCSS('text-decoration-line', 'line-through');
    }
    await expect(page.locator('#objetivos'))
      .toHaveAttribute('data-descansos', '2');
    await expect(page.locator('#obj-descansos span.si')).toHaveCount(2);

    // El tercero ya no se deja.
    await ir(dias[2]);
    await caja('Ejercicio 3').click();
    await expect(page.locator('#toast')).toContainText('2 descansos');
    await expect(caja('Ejercicio 3')).toHaveAttribute('aria-checked', 'false');

    // Palomearla quita el descanso; y se puede volver a quitar.
    await ir(dias[0]);
    await fila(page, 'Ejercicio 1').locator('.palomita').check();
    await expect(caja('Ejercicio 1')).toHaveAttribute('aria-checked', 'false');
    await expect(page.locator('#objetivos'))
      .toHaveAttribute('data-descansos', '1');
    expect(errores).toEqual([]);
  });

test('precarga del 10 dic: ejercicio 🔁, tareas y objetivos, una vez', async ({
  browser,
}) => {
  const errores = [];
  const { page, uid } = await abrir(browser, 'compu', 'plan10', errores,
    COMPU, '/?emu&semilla=dic-10');
  await expect.poll(async () => (await enServidor(uid, 'recurrentes'))
    .length).toBe(3);
  // Las de hoy en adelante (lo de días pasados no se carga).
  const n = faltan(semilla(0), { actividades: [], plantillas: new Map() },
    hoy()).filter((x) => x.col === 'actividades').length;
  const tareas = async () => (await enServidor(uid)).length;
  await expect.poll(tareas).toBe(n);
  if (hoy() <= '2026-12-13') {
    await expect.poll(async () => (await enServidor(uid, 'objetivos'))
      .length).toBe(1);
  }
  // Recargar no duplica nada.
  await page.reload();
  await expect(page.locator('#app')).toBeVisible();
  await page.waitForTimeout(1500);
  expect(await tareas()).toBe(n);
  expect((await enServidor(uid, 'recurrentes')).length).toBe(3);
  expect(errores).toEqual([]);
});

// El horario llega justo al fondo de la pantalla en los 3 tamaños,
// con los 3 objetivos arriba (si no, en la noche "ahora" quedaba
// debajo de la pantalla).
for (const [nombre, tam] of [['iPhone', IPHONE], ['iPad', IPAD],
  ['compu', COMPU]]) {
  test(`el horario cabe en la pantalla (${nombre})`, async ({ browser }) => {
    const errores = [];
    const { page } = await abrir(browser, nombre, `obj-cabe-${nombre}`,
      errores, tam);
    await page.locator('#objetivos').click();
    await page.fill('#obj-1', 'Un objetivo largo que ocupa todo el renglón');
    await page.fill('#obj-2', 'Otro objetivo largo que ocupa todo el renglón');
    await page.fill('#obj-3', 'Y otro más');
    await page.click('#obj-form button[type=submit]');
    if (await page.locator('#vistas').isVisible()) {
      await page.click('#vistas [data-vista="horario"]');
    }
    const caja = page.locator('#horario-caja');
    await expect(caja).toBeVisible();
    const fondo = async () => {
      const r = await caja.boundingBox();
      return Math.round(r.y + r.height);
    };
    await expect.poll(fondo).toBeLessThanOrEqual(tam.height);
    expect(await fondo()).toBeGreaterThan(tam.height - 40); // sin hueco
    expect(errores).toEqual([]);
  });
}
