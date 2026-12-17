// ↺ Reset: sin hora y a 30 min en el orden de la lista; se acomodan
// desde la línea roja y lo que pasa de medianoche sigue en la
// madrugada (otro tono).
import { test, expect } from '@playwright/test';
import {
  abrir, agregar, editar, guardarEditor, esperarNube, nombres, fila,
  IPHONE,
} from './ayuda.js';

const hora = (page, n) => page.locator(
  `#horario-bloques .bloque[data-nombre="${n}"] .b-hora`);

test('↺ reset de noche: sin hora, 30 min en orden y a la madrugada',
  async ({ browser }) => {
    const errores = [];
    const { page } = await abrir(browser, 'iPhone', 'reac1', errores, IPHONE);
    for (const n of ['Uno', 'Dos', 'Tres', 'Cuatro']) await agregar(page, n);
    // Ya de noche (después de crearlas, para que no empaten su orden).
    const noche = new Date();
    noche.setHours(23, 10, 0, 0);
    await page.clock.setFixedTime(noche);
    await editar(page, 'Dos');
    await page.fill('#ed-hora', '08:00');
    await guardarEditor(page);
    await expect.poll(() => nombres(page))
      .toEqual(['Dos', 'Uno', 'Tres', 'Cuatro']);
    await esperarNube(page, 'ok');

    await expect(page.locator('#btn-reset')).toHaveText('↺ Reset');
    await page.click('#btn-reset');
    await expect(page.locator('#toast')).toContainText('↺ Reset: 4');
    // Quedan sin hora (para volver a ponérsela), solo con su estimado.
    await expect(fila(page, 'Dos').locator('.meta')).toHaveText('30 min');
    await page.click('#vistas [data-vista="horario"]');
    await expect(hora(page, 'Dos')).toHaveText('23:10–23:40');
    await expect(hora(page, 'Uno')).toHaveText('23:40–0:10');
    await expect(hora(page, 'Tres')).toHaveText('0:10–0:40');
    await expect(hora(page, 'Cuatro')).toHaveText('0:40–1:10');
    await expect(page.locator('.zona-madrugada')).toBeVisible();
    await expect(page.locator('.bloque.pasada')).toHaveCount(3);
    await expect(page.locator('#horario-fuera')).toBeHidden();

    // Deshacer: Dos vuelve a las 8:00.
    await page.click('#toast .toast-accion');
    await expect(hora(page, 'Dos')).toHaveText('8:00–8:40');
    // El reloj falso de la prueba hace que Firestore se queje.
    expect(errores.filter((e) => !e.includes('update time that is in the')))
      .toEqual([]);
  });
