// 📅 Agendadas: el botón cambia el backlog por lo que ya tiene fecha,
// por categoría y en orden de tiempo.
import { test, expect } from '@playwright/test';
import {
  abrir, agregar, fila, editar, guardarEditor, esperarNube, elegirDia,
  ponerCategoria, enServidor, IPHONE, COMPU, IPAD,
} from './ayuda.js';
import { hoy, sumarDias } from '../js/util/fechas.js';

const HOY = hoy();
const EN3 = sumarDias(HOY, 3);

// Títulos de grupo y filas, como se ven.
const verLista = (page, lista) => page.locator(`${lista} > li`)
  .evaluateAll((l) => l.map((x) => x.dataset.nombre ?? x.textContent));

async function llenar(page) {
  await elegirDia(page, EN3);
  await agregar(page, 'Barniz');
  await editar(page, 'Barniz');
  await ponerCategoria(page, 'Taller');
  await guardarEditor(page);
  await agregar(page, 'Dentista');
  await elegirDia(page, HOY);
  await agregar(page, 'Lijar', 'Taller');
}
const ESPERADO = ['Taller · 2', 'Lijar', 'Barniz', 'Otros · 1', 'Dentista'];

for (const [nombre, tam] of [['compu', COMPU], ['iPad', IPAD]]) {
  test(`${nombre}: agendadas en la columna izquierda`, async ({ browser }) => {
    const errores = [];
    const { page, uid } = await abrir(
      browser, nombre, `age-${nombre}`, errores, tam);
    await page.fill('#txt-lado', 'Pendiente');
    await page.click('#cats-lado [data-cat="Otros"]');
    await page.press('#txt-lado', 'Enter');
    await llenar(page);
    const boton = page.locator('#lado .ver-agendadas');
    await boton.click();
    await expect(page.locator('#lado-titulo')).toHaveText('Agendadas · 3');
    await expect(page.locator('#form-lado')).toBeHidden();
    await expect.poll(() => verLista(page, '#lista-lado')).toEqual(ESPERADO);
    await expect(page.locator('#lista-lado [data-nombre="Lijar"] .meta'))
      .toContainText('Hoy');
    await page.screenshot({ path: `test-results/capturas/age-${nombre}.png` });

    if (nombre === 'compu') {
      // Soltar ahí no la manda al backlog.
      await fila(page, 'Lijar').dragTo(page.locator('#lista-lado'));
      await page.locator('#lista-lado [data-nombre="Barniz"]')
        .dragTo(page.locator('#lado-titulo'));
      await esperarNube(page, 'ok');
      const docs = await enServidor(uid);
      const fecha = (n) => docs.find((d) => d.nombre === n).fecha;
      expect([fecha('Lijar'), fecha('Barniz')]).toEqual([HOY, EN3]);
      // A un día de la lista sí.
      await page.locator('#lista-lado [data-nombre="Barniz"]')
        .dragTo(page.locator('#lista'));
      await expect(fila(page, 'Barniz')).toHaveCount(1);
    }
    // Se recuerda; con el mismo botón vuelve el backlog.
    await esperarNube(page, 'ok');
    await page.reload();
    await expect(page.locator('#lado-titulo')).toHaveText('Agendadas · 3');
    await boton.click();
    await expect(page.locator('#lado-titulo')).toHaveText('Backlog · 1');
    await expect(page.locator('#form-lado')).toBeVisible();
    expect(errores).toEqual([]);
  });
}

test('iPhone: agendadas en Backlog; palomear la quita', async ({ browser }) => {
  const errores = [];
  const { page } = await abrir(browser, 'iPhone', 'age-i', errores, IPHONE);
  await llenar(page);
  await elegirDia(page, 'backlog');
  await page.screenshot({ path: 'test-results/capturas/age-iphone-0.png' });
  await page.click('#agendadas-dia');
  await expect.poll(() => verLista(page, '#lista')).toEqual(ESPERADO);
  await expect(page.locator('#form-nueva')).toBeHidden();
  await page.screenshot({ path: 'test-results/capturas/age-iphone.png' });
  await fila(page, 'Lijar').locator('.palomita').click();
  await expect(fila(page, 'Lijar')).toHaveCount(0);
  await elegirDia(page, HOY);
  await expect(page.locator('#form-nueva')).toBeVisible();
  await expect(page.locator('#agendadas-dia')).toBeHidden();
  expect(errores).toEqual([]);
});

for (const [nombre, tam] of [['compu', COMPU], ['iPhone', IPHONE]]) {
  test(`${nombre}: clic en la categoría la minimiza`, async ({ browser }) => {
    const errores = [];
    const { page } = await abrir(
      browser, nombre, `min-${nombre}`, errores, tam);
    await llenar(page);
    const enCompu = nombre === 'compu';
    const lista = enCompu ? '#lista-lado' : '#lista';
    if (!enCompu) await elegirDia(page, 'backlog');
    await page.click(enCompu ? '#lado .ver-agendadas' : '#agendadas-dia');
    await expect.poll(() => verLista(page, lista)).toEqual(ESPERADO);
    const taller = page.locator(`${lista} [data-categoria="Taller"] button`);
    await taller.click();
    const cerrada = ['Taller · 2', 'Otros · 1', 'Dentista'];
    await expect.poll(() => verLista(page, lista)).toEqual(cerrada);
    await expect(taller).toHaveAttribute('aria-expanded', 'false');
    await page.screenshot({ path: `test-results/capturas/min-${nombre}.png` });
    // Se recuerda al volver a abrir.
    await esperarNube(page, 'ok');
    await page.reload();
    if (!enCompu) await elegirDia(page, 'backlog');
    await expect.poll(() => verLista(page, lista)).toEqual(cerrada);
    // Agregar al backlog en una minimizada la abre.
    await page.click(enCompu ? '#lado .ver-agendadas' : '#agendadas-dia');
    const [txt, cats] = enCompu
      ? ['#txt-lado', '#cats-lado'] : ['#txt-nueva', '#cats-nueva'];
    await page.fill(txt, 'Pulir');
    await page.click(`${cats} [data-cat="Taller"]`);
    await page.press(txt, 'Enter');
    await expect.poll(() => verLista(page, lista))
      .toEqual(['Taller · 1', 'Pulir', 'Otros · 0']);
    await taller.click();
    await expect.poll(() => verLista(page, lista))
      .toEqual(['Taller · 1', 'Otros · 0']);
    await taller.click();
    await expect(page.locator(`${lista} [data-nombre="Pulir"]`)).toHaveCount(1);
    expect(errores).toEqual([]);
  });
}
