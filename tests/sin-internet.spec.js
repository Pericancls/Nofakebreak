// La app instalada abre sin internet y muestra lo guardado.
import { test, expect } from '@playwright/test';
import {
  abrir, agregar, fila, esperarNube, nombresEnServidor, IPHONE,
} from './ayuda.js';

test('abre sin internet y sube lo pendiente al volver', async ({
  browser,
}) => {
  const errores = [];
  const { ctx, page, uid } =
    await abrir(browser, 'iPhone', 'offline', errores, IPHONE);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await agregar(page, 'Guardada');
  await esperarNube(page, 'ok');

  await ctx.setOffline(true);
  // Confirma que de verdad no hay red (ni para el service worker).
  const antes = errores.length;
  const hayRed = await page.evaluate(() =>
    fetch(`/no-existe-${Date.now()}`).then(() => true, () => false));
  expect(hayRed).toBe(false);
  await page.waitForTimeout(300);
  // Esa petición falla a propósito; su aviso no cuenta como error.
  errores.splice(antes, errores.length - antes,
    ...errores.slice(antes).filter((e) => !e.includes('net::ERR_FAILED')));

  await page.reload();
  await expect(page.locator('#app')).toBeVisible();
  await expect(fila(page, 'Guardada')).toHaveCount(1);
  await agregar(page, 'Sin red');
  await expect(page.locator('#nube'))
    .toHaveText('Sin internet · guardado aquí');

  await ctx.setOffline(false);
  await esperarNube(page, 'ok');
  await expect.poll(() => nombresEnServidor(uid))
    .toEqual(['Guardada', 'Sin red']);
  expect(errores).toEqual([]);
});
