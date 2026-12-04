// Fase 5: Registro (calendario, línea de 24 h, editar bloques).
import { test, expect } from '@playwright/test';
import { abrir, agregar, arrastrar, IPHONE, VERSION } from './ayuda.js';
import { hoy, sumarDias } from '../js/util/fechas.js';

test('registro: bloques del día, editar horas, borrar y no hecho', async ({
  browser,
}) => {
  const errores = [];
  const { page } = await abrir(browser, 'iPhone', 'reg1', errores, IPHONE);
  await agregar(page, 'Hoy pendiente');
  const ayer = sumarDias(hoy(), -1);
  await page.evaluate(async ({ v, ayer }) => {
    const { guardar } = await import(`/js/nucleo/datos.js?v=${v}`);
    const [a, m, d] = ayer.split('-').map(Number);
    const t = (h, mi) => new Date(a, m - 1, d, h, mi).getTime();
    guardar('actividades', 'cot', {
      nombre: 'Cotizar', fecha: ayer, hecha: true, hechaEn: t(9, 30),
      orden: 1, creado: 1,
    });
    guardar('actividades', 'iva', {
      nombre: 'Llamar a Iván', fecha: ayer, orden: 2, creado: 2,
    });
    guardar('bloques', 'b1', {
      actividad: 'cot', nombre: 'Cotizar', fecha: ayer,
      inicio: t(9, 0), fin: t(9, 30),
    });
  }, { v: VERSION, ayer });

  await page.click('#pantallas [data-pantalla="registro"]');
  await expect(page.locator('#registro')).toBeVisible();
  await expect(page.locator('#planear')).toBeHidden();
  await expect(page.locator('#reg-no-titulo')).toHaveText('Pendiente (1)');

  if (ayer.slice(0, 7) !== hoy().slice(0, 7)) await page.click('#reg-antes');
  await page.click(`#reg-cal [data-fecha="${ayer}"]`);
  const bloque = page.locator('#reg-bloques .bloque[data-nombre="Cotizar"]');
  await expect(bloque.locator('.b-hora')).toHaveText('9:00–9:30 · 30 min');
  await expect(page.locator('#reg-resumen')).toContainText('30 min');
  await expect(page.locator('#reg-resumen')).toContainText('✓ 1 de 2');
  await expect(page.locator('#reg-no-titulo')).toHaveText('No se hizo (1)');
  await expect(page.locator('#reg-lista-no li')).toHaveText(['Llamar a Iván']);

  // Editar: empezó antes.
  await bloque.click();
  await expect(page.locator('#bloque-editor')).toBeVisible();
  await page.fill('#be-inicio', '08:45');
  await page.click('#be-form button[type=submit]');
  await expect(bloque.locator('.b-hora')).toHaveText('8:45–9:30 · 45 min');
  // Color, leyenda con su tiempo y % del día.
  await expect(page.locator('#reg-leyenda .reg-ley')).toHaveText([/Cotizar45 min/]);
  await expect(page.locator('#reg-tira i')).toHaveCount(1);
  await expect(page.locator('#reg-resumen')).toContainText('% del día');

  // Arrastrar 30 px = 30 min más tarde.
  await arrastrar(page, bloque, 30);
  await expect(bloque.locator('.b-hora')).toHaveText('9:15–10:00 · 45 min');

  // Borrar y deshacer.
  await bloque.click();
  await page.click('#be-borrar');
  await expect(bloque).toHaveCount(0);
  await page.click('.toast-accion');
  await expect(bloque).toHaveCount(1);

  // De regreso a Planear.
  await page.click('#pantallas [data-pantalla="planear"]');
  await expect(page.locator('#planear')).toBeVisible();
  expect(errores).toEqual([]);
});
