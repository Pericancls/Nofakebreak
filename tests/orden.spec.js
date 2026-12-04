// Reordenar la lista del día: en la compu arrastrando con el mouse; en
// el iPhone dejando presionada la fila. Las de hora van en su hora.
import { test, expect } from '@playwright/test';
import {
  abrir, agregar, fila, editar, guardarEditor, esperarNube, nombres,
  IPHONE, COMPU, IPAD,
} from './ayuda.js';

async function conHora(page, nombre, hora) {
  await editar(page, nombre);
  await page.fill('#ed-hora', hora);
  await guardarEditor(page);
}

test('compu: arrastrar para reordenar; las de hora en su hora', async ({
  browser,
}) => {
  const errores = [];
  const { page } = await abrir(browser, 'Compu', 'ord1', errores, COMPU);
  for (const n of ['A', 'B', 'C', 'Junta']) await agregar(page, n);
  // Una a las 6:00: ya pasó, así que va antes de lo que empieza ahora.
  await conHora(page, 'Junta', '06:00');
  await expect.poll(() => nombres(page)).toEqual(['Junta', 'A', 'B', 'C']);

  // C arriba de A.
  await esperarNube(page, 'ok');
  await fila(page, 'C').dragTo(fila(page, 'A'), {
    targetPosition: { x: 40, y: 5 },
  });
  await expect.poll(() => nombres(page)).toEqual(['Junta', 'C', 'A', 'B']);

  // La de hora no se reordena a mano.
  await esperarNube(page, 'ok');
  await fila(page, 'Junta').dragTo(fila(page, 'B'), {
    targetPosition: { x: 40, y: 40 },
  });
  await expect(page.locator('#toast')).toContainText('Tiene hora');
  await expect.poll(() => nombres(page)).toEqual(['Junta', 'C', 'A', 'B']);

  // Se queda así al volver a abrir.
  await esperarNube(page, 'ok');
  await page.reload();
  await expect.poll(() => nombres(page)).toEqual(['Junta', 'C', 'A', 'B']);
  expect(errores).toEqual([]);
});

test('iPhone: presionar la fila y moverla', async ({ browser }) => {
  const errores = [];
  const { page } = await abrir(browser, 'iPhone', 'ord2', errores, IPHONE);
  for (const n of ['Uno', 'Dos', 'Tres']) await agregar(page, n);
  await esperarNube(page, 'ok');
  const de = await fila(page, 'Tres').locator('.frente').boundingBox();
  const a = await fila(page, 'Uno').locator('.frente').boundingBox();
  const x = de.x + de.width / 2;
  await page.mouse.move(x, de.y + de.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(550); // presionada
  for (let i = 1; i <= 8; i++) {
    const y = de.y + de.height / 2 + ((a.y + 5 - de.y - de.height / 2) * i) / 8;
    await page.mouse.move(x, y);
  }
  await expect(fila(page, 'Uno')).toHaveClass(/va-antes/);
  await page.mouse.up();
  await expect.poll(() => nombres(page)).toEqual(['Tres', 'Uno', 'Dos']);
  // El "clic" de soltarla no abre el editor.
  await page.waitForTimeout(300);
  await expect(page.locator('#editor')).toBeHidden();
  expect(errores).toEqual([]);
});

test('iPad horizontal: tres columnas y arrastrar con el dedo', async ({
  browser,
}) => {
  const errores = [];
  const { page } = await abrir(browser, 'iPad', 'ord3', errores, IPAD);
  await expect(page.locator('#lado')).toBeVisible();
  await expect(page.locator('#horario')).toBeVisible();
  await page.fill('#txt-lado', 'Pulir mesa');
  await page.press('#txt-lado', 'Enter');
  const lado = page.locator('#lista-lado li[data-nombre="Pulir mesa"]');
  await expect(lado).toHaveCount(1);
  await esperarNube(page, 'ok');
  // El horario hasta arriba (6:00) y quieto.
  const caja = page.locator('#horario-caja');
  await caja.evaluate((c) => {
    c.dispatchEvent(new WheelEvent('wheel'));
    c.scrollTop = 0;
  });

  // Dedo de verdad: presionar, esperar y llevarla a las 10:00.
  const cdp = await page.context().newCDPSession(page);
  const toque = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
  });
  const de = await lado.locator('.frente').boundingBox();
  const h = await caja.boundingBox();
  const x0 = de.x + de.width / 2;
  const y0 = de.y + de.height / 2;
  const x1 = h.x + h.width / 2;
  const y1 = h.y + 1 + 8 + (600 - 360) * 1.2;
  await toque('touchStart', x0, y0);
  await page.waitForTimeout(550);
  for (let i = 1; i <= 10; i++) {
    await toque('touchMove', x0 + ((x1 - x0) * i) / 10,
      y0 + ((y1 - y0) * i) / 10);
  }
  await expect(page.locator('.fantasma')).toHaveCount(1);
  await expect(page.locator('.sombra-hora')).toContainText('10:00');
  await toque('touchEnd');
  await expect(page.locator('#duracion')).toBeVisible();
  await page.click('#dur-opciones [data-min="30"]');
  await expect(page.locator(
    '#horario-bloques .bloque[data-nombre="Pulir mesa"] .b-hora'))
    .toHaveText('10:00–10:30');
  await expect(lado).toHaveCount(0);
  await expect(page.locator('.fantasma')).toHaveCount(0);
  expect(errores).toEqual([]);
});

// Grupos del backlog como se ven: ['Taller · 2', …].
const grupos = (page, lista) => page.locator(`${lista} .grupo`)
  .evaluateAll((g) => g.map((x) => x.textContent));
const enLista = (page, lista) => page.locator(`${lista} li.fila`)
  .evaluateAll((lis) => lis.map((li) => li.dataset.nombre));

async function categoria(page, lista, nombre, cat) {
  await page.click(`${lista} li[data-nombre="${nombre}"] .frente`);
  await page.fill('#ed-categoria', cat);
  await guardarEditor(page);
}

test('compu: arrastrar en el backlog a otra categoría', async ({
  browser,
}) => {
  const errores = [];
  const { page } = await abrir(browser, 'Compu', 'ord4', errores, COMPU);
  for (const n of ['Mesa', 'Silla']) {
    await page.fill('#txt-lado', n);
    await page.press('#txt-lado', 'Enter');
  }
  await categoria(page, '#lista-lado', 'Mesa', 'Taller');
  await expect.poll(() => grupos(page, '#lista-lado'))
    .toEqual(['Taller · 1', 'Sin categoría · 1']);

  // Silla sobre el título "Taller": queda primera de Taller.
  await esperarNube(page, 'ok');
  await page.locator('#lista-lado li[data-nombre="Silla"]')
    .dragTo(page.locator('#lista-lado .grupo').first());
  await expect.poll(() => grupos(page, '#lista-lado')).toEqual(['Taller · 2']);
  await expect.poll(() => enLista(page, '#lista-lado'))
    .toEqual(['Silla', 'Mesa']);
  await expect(page.locator('#toast')).toContainText('Silla → Taller');

  // Del día al backlog, abajo de Mesa: entra a Taller al final.
  await agregar(page, 'Barniz');
  await esperarNube(page, 'ok');
  await fila(page, 'Barniz').dragTo(
    page.locator('#lista-lado li[data-nombre="Mesa"]'),
    { targetPosition: { x: 40, y: 40 } });
  await expect.poll(() => enLista(page, '#lista-lado'))
    .toEqual(['Silla', 'Mesa', 'Barniz']);
  await expect(fila(page, 'Barniz')).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('iPhone: en el backlog, presionar y llevar a otra categoría', async ({
  browser,
}) => {
  const errores = [];
  const { page } = await abrir(browser, 'iPhone', 'ord5', errores, IPHONE);
  await page.click('#dias [data-valor="backlog"]');
  for (const n of ['Clavos', 'Lija']) await agregar(page, n);
  await categoria(page, '#lista', 'Clavos', 'Compras');
  await expect.poll(() => grupos(page, '#lista'))
    .toEqual(['Compras · 1', 'Sin categoría · 1']);
  await esperarNube(page, 'ok');
  const de = await fila(page, 'Lija').locator('.frente').boundingBox();
  const a = await page.locator('#lista .grupo').first().boundingBox();
  const x = de.x + de.width / 2;
  const y0 = de.y + de.height / 2;
  const y1 = a.y + a.height / 2;
  await page.mouse.move(x, y0);
  await page.mouse.down();
  await page.waitForTimeout(550);
  for (let i = 1; i <= 8; i++) {
    await page.mouse.move(x, y0 + ((y1 - y0) * i) / 8);
  }
  await page.mouse.up();
  await expect.poll(() => grupos(page, '#lista')).toEqual(['Compras · 2']);
  await expect.poll(() => nombres(page)).toEqual(['Lija', 'Clavos']);
  expect(errores).toEqual([]);
});
