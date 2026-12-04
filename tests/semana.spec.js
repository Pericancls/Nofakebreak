// Fase 8: Semana (revisión semanal en gráficas).
import { test, expect } from '@playwright/test';
import { abrir, agregar, fila, IPHONE } from './ayuda.js';

test('semana: gráficas con promedio y dato al tocar', async ({ browser }) => {
  const errores = [];
  const { page } = await abrir(browser, 'iPhone', 'sem1', errores, IPHONE);
  await agregar(page, 'Uno');
  await agregar(page, 'Dos');
  await fila(page, 'Uno').locator('.palomita').check();
  await page.click('#pantallas [data-pantalla="semana"]');
  await expect(page.locator('#semana')).toBeVisible();
  const tarjetas = page.locator('#sem-graficas .med-tarjeta h3');
  await expect(tarjetas).toHaveText(['Hecho vs planeado',
    'Tiempo registrado (5:00–23:00)', 'Hora de dormir (fin de lo último)',
    'Ejercicio', 'Lo que más se movió', 'Pasos: % terminadas',
    'Pasos: veces movida (promedio)', 'Backlog por categoría']);
  const hecho = page.locator('.med-tarjeta').first();
  await expect(hecho.locator('.med-prom')).toHaveCount(1);
  await expect(hecho.locator('text', { hasText: '50%' })).toHaveCount(1);
  await expect(page.locator('#sem-despues')).toBeDisabled();
  await page.click('#sem-antes');
  await expect(page.locator('#sem-despues')).toBeEnabled();
  expect(errores).toEqual([]);
});
