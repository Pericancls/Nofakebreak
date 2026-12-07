// 📅 del pie: pedir el calendario del iPhone y, con enlace, copiarlo.
import { test, expect } from '@playwright/test';
import { abrir, COMPU } from './ayuda.js';

const REST = 'http://127.0.0.1:8080/v1/projects/demo-nofakebreak'
  + '/databases/(default)/documents';

test('📅 pide el calendario; con enlace lo copia', async ({ browser }) => {
  const errores = [];
  const { page, uid, ctx } = await abrir(browser, 'compu', 'cal', errores, COMPU);
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  const btn = page.locator('#btn-cal');
  await expect(btn).toHaveText('📅 Ver en el calendario');
  await btn.click();
  await expect(page.locator('#toast')).toContainText('en unos minutos');
  await expect(btn).toHaveText('📅 Preparando calendario…');

  // Lo que haría el robot: deja el enlace.
  const url = 'https://gist.githubusercontent.com/yo/g1/raw/nofakebreak.ics';
  const r = await fetch(`${REST}/v2/${uid}/calendario/feed?updateMask.fieldPaths=url`
    + '&updateMask.fieldPaths=actualizado', {
    method: 'PATCH',
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: {
      url: { stringValue: url }, actualizado: { integerValue: String(Date.now() + 1e6) },
    } }),
  });
  expect(r.ok).toBe(true);
  await expect(btn).toHaveText('📅 Calendario');
  await btn.click();
  await expect(page.locator('#toast')).toContainText('Enlace copiado');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url);
  expect(errores).toEqual([]);
  await ctx.close();
});
