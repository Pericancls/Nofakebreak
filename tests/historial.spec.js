// Fase 7: traer de la app vieja (v1).
import { test, expect } from '@playwright/test';
import { abrir, esperarNube, enServidor, IPHONE, VERSION } from './ayuda.js';
import { hoy, sumarDias } from '../js/util/fechas.js';

test('la primera vez: palomear lo que sigue vivo; el registro viejo se ve', async ({
  browser,
}) => {
  const errores = [];
  const { page, uid } = await abrir(browser, 'iPhone', 'his1', errores, IPHONE);
  const ayer = sumarDias(hoy(), -1);
  const manana = sumarDias(hoy(), 1);
  // El doc de la v1 (en el emulador vive en v2/{uid}/pruebas/v1).
  await page.evaluate(async ({ v, ayer, manana }) => {
    const { guardar } = await import(`/js/nucleo/datos.js?v=${v}`);
    const [a, m, d] = ayer.split('-').map(Number);
    const t = (h, mi) => new Date(a, m - 1, d, h, mi).getTime();
    guardar('pruebas', 'v1', {
      bl: [{ id: 'b1', n: 'Cabecera mamá', m: 60, c: 1 },
        { id: 'b2', n: 'Algo viejo', m: 30, c: 2 }],
      recs: [], plans: { [manana]: [{ id: 'p1', n: 'Junta obra', m: 60, t: '11:00' }] },
      log: [{ d: ayer, h: '9:00', n: 'Correr', real: 30,
        segs: [{ s: t(9, 0), e: t(9, 30) }] }],
    });
  }, { v: VERSION, ayer, manana });
  // Que ya esté en el servidor antes de recargar.
  await expect.poll(async () => (await enServidor(uid, 'pruebas')).length)
    .toBe(1);
  await page.reload();

  const dlg = page.locator('#importar');
  await expect(dlg).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('#imp-registro')).toContainText('1 días');
  await expect(page.locator('#imp-lista .imp-nombre'))
    .toHaveText(['Cabecera mamá', 'Algo viejo', 'Junta obra']);
  await page.locator('#imp-lista label', { hasText: 'Cabecera mamá' }).locator('input').check();
  await page.locator('#imp-lista label', { hasText: 'Junta obra' }).locator('input').check();
  await expect(page.locator('#imp-pasar')).toHaveText('Pasar (2)');
  await page.click('#imp-pasar');
  await expect(dlg).toBeHidden();

  await expect.poll(async () => (await enServidor(uid))
    .filter((d) => !d.borrado).map((d) => `${d.nombre}|${d.fecha}`).sort())
    .toEqual(['Cabecera mamá|null', `Junta obra|${manana}`]);

  // El registro viejo se ve en el Registro (gris, no cuenta).
  await page.click('#pantallas [data-pantalla="registro"]');
  if (ayer.slice(0, 7) !== hoy().slice(0, 7)) await page.click('#reg-antes');
  await page.click(`#reg-cal [data-fecha="${ayer}"]`);
  await expect(page.locator('#reg-bloques .bloque.v1')).toHaveText(/Correr/);
  await expect(page.locator('#reg-resumen')).toContainText('v1, no cuenta');

  // Ya no vuelve a salir.
  await esperarNube(page, 'ok');
  await page.reload();
  await expect(page.locator('#app')).toBeVisible();
  await esperarNube(page, 'ok');
  await page.waitForTimeout(800);
  await expect(dlg).toBeHidden();
  expect(errores).toEqual([]);
});
