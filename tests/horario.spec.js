// Fase 3: horario del día, palomita en la lista, backlog por categoría
// y la precarga del 4 dic.
import { test, expect } from '@playwright/test';
import {
  abrir, agregar, fila, esperarNube, editar, guardarEditor, deslizar,
  elegirDia, nombresEnServidor, arrastrar, IPHONE, COMPU, ponerCategoria,
} from './ayuda.js';
import { hoy, sumarDias } from '../js/util/fechas.js';

const HOY = hoy();
const MANANA = sumarDias(HOY, 1);

const bloque = (page, nombre, tipo = '') => page.locator(
  `#horario-bloques .bloque[data-nombre="${nombre}"]${tipo}`);

async function ponerHora(page, nombre, hora, duracion) {
  await editar(page, nombre);
  await page.fill('#ed-hora', hora);
  if (duracion) await page.fill('#ed-duracion', String(duracion));
  await guardarEditor(page);
}

const verComo = (page, vista) => page.click(`#vistas [data-vista="${vista}"]`);

test('horario: fijas a su hora, sin hora en los huecos, 🚗 y choque', async ({
  browser,
}) => {
  const errores = [];
  const { page } = await abrir(browser, 'iPhone', 'hor1', errores, IPHONE);

  // Mañana: lo sin hora empieza a las 6:00.
  await elegirDia(page, MANANA);
  await agregar(page, 'Junta');
  await ponerHora(page, 'Junta', '06:30', 60);
  await agregar(page, 'Correo');
  await agregar(page, 'Cotizar');
  await editar(page, 'Cotizar');
  await page.fill('#ed-duracion', '20');
  await guardarEditor(page);

  await verComo(page, 'horario');
  await expect(page.locator('#horario')).toBeVisible();
  await expect(page.locator('#lista')).toBeHidden();
  await expect(bloque(page, 'Junta').locator('.b-hora')).toHaveText('6:30–7:30');
  // Correo (40 min) no cabe antes de la junta → después.
  await expect(bloque(page, 'Correo').locator('.b-hora')).toHaveText('7:30–8:10');
  await expect(bloque(page, 'Cotizar').locator('.b-hora')).toHaveText('8:10–8:30');

  // Palomear desde el bloque.
  await bloque(page, 'Junta').locator('.palomita').check();
  await expect(bloque(page, 'Junta')).toHaveClass(/hecha/);

  // Tocar el bloque abre el editor: 🚗 traslado.
  await bloque(page, 'Cotizar').locator('.b-nombre').click();
  await expect(page.locator('#editor')).toBeVisible();
  await page.fill('#ed-hora', '12:00');
  await page.check('#ed-traslado');
  await expect(page.locator('#ed-candado')).toBeChecked();
  await guardarEditor(page);
  await expect(bloque(page, 'Cotizar', '[data-tipo="traslado"]')
    .locator('.b-hora')).toHaveText('11:30–12:00');

  // Algo a la misma hora que un 🔒 → choque en rojo.
  await verComo(page, 'lista');
  await agregar(page, 'Llamada');
  await ponerHora(page, 'Llamada', '11:45', 10);
  await verComo(page, 'horario');
  await expect(bloque(page, 'Llamada')).toHaveClass(/choque/);

  // Hoy: la línea de la hora actual (si estamos entre 6:00 y 24:00).
  await elegirDia(page, HOY);
  const h = new Date().getHours();
  if (h >= 6) await expect(page.locator('#horario-ahora')).toBeVisible();

  // La vista elegida se recuerda.
  await page.reload();
  await expect(page.locator('#horario')).toBeVisible();
  expect(errores).toEqual([]);
});

test('palomita en la lista y backlog por categoría (→ pasa a hoy)', async ({
  browser,
}) => {
  const errores = [];
  const { page } = await abrir(browser, 'iPhone', 'hor2', errores, IPHONE);

  await agregar(page, 'Revisar planos');
  const palomita = fila(page, 'Revisar planos').locator('.palomita');
  await palomita.check();
  await expect(fila(page, 'Revisar planos')).toHaveClass(/hecha/);
  await palomita.uncheck();
  await expect(fila(page, 'Revisar planos')).not.toHaveClass(/hecha/);

  await elegirDia(page, 'backlog');
  for (const [nombre, cat] of [['Anillos', 'Boda'], ['Escritorio Iván',
    'PICUM – Clientes'], ['Suelta', ''], ['Confesarse', 'Boda']]) {
    await agregar(page, nombre);
    if (!cat) continue;
    await editar(page, nombre);
    await ponerCategoria(page, cat);
    await guardarEditor(page);
  }
  await expect(page.locator('#lista .grupo')).toHaveText([
    'Boda · 2', 'PICUM – Clientes · 1', 'Otros · 1',
  ]);
  // El editor sugiere las categorías que ya existen.
  await editar(page, 'Suelta');
  await expect(page.locator('#ed-categorias .chip-cat'))
    .toHaveText(['Boda', 'PICUM – Clientes', 'Otros']);
  await page.click('#ed-cancelar');

  // En el backlog, → la pasa a hoy (y se quita del backlog).
  await deslizar(page, 'Anillos', 150);
  await expect(page.locator('#toast')).toContainText('Anillos → Hoy');
  await expect(fila(page, 'Anillos')).toHaveCount(0);
  await expect(page.locator('#lista .grupo').first()).toHaveText('Boda · 1');
  await elegirDia(page, HOY);
  await expect(fila(page, 'Anillos')).toHaveCount(1);
  expect(errores).toEqual([]);
});

test('precarga del 4 dic: una sola vez, sin duplicar', async ({ browser }) => {
  const errores = [];
  const { page, uid } = await abrir(browser, 'iPhone', 'semilla', errores,
    IPHONE, '/?emu&semilla=dic-4');
  await elegirDia(page, 'backlog');
  await expect(page.locator('#lista .grupo')).toHaveText([
    'Boda · 5', 'PICUM – Clientes · 5', 'PICUM – Ventas y negocio · 2',
    'Casa · 3', 'Personal · 1',
  ]);
  const esperadas = 16 + (HOY <= '2026-12-04' ? 5 : 0);
  await expect.poll(async () => (await nombresEnServidor(uid)).length)
    .toBe(esperadas);

  // Borrar una y recargar: no regresa ni se duplica nada.
  await editar(page, 'Confesarse');
  await page.click('#ed-borrar');
  await expect.poll(async () => (await nombresEnServidor(uid)).length)
    .toBe(esperadas - 1);
  await page.reload();
  await elegirDia(page, 'backlog');
  await expect(page.locator('#lista .grupo').first()).toHaveText('Boda · 4');
  await page.waitForTimeout(1500);
  expect((await nombresEnServidor(uid)).length).toBe(esperadas - 1);
  expect(errores).toEqual([]);
});

test('lo ya hecho se arrastra en el horario; ya no hay botones rápidos',
  async ({ browser }) => {
  const errores = [];
  const { page } = await abrir(browser, 'iPhone', 'hor4', errores, IPHONE);
  await expect(page.locator('#rapidos, #corriendo, #horario-rapidos'))
    .toHaveCount(0);
  await agregar(page, 'Bañarme');
  await expect(fila(page, 'Bañarme').locator('button')).toHaveCount(0);
  await fila(page, 'Bañarme').locator('.palomita').check();
  await page.click('#vistas [data-vista="horario"]');
  const b = page.locator('#horario-bloques .bloque.hecha[data-nombre="Bañarme"]');
  await expect(b).toHaveCount(1);
  await expect(b).toHaveClass(/arrastrable/);
  const ini = Number(await b.getAttribute('data-ini'));
  const fin = Number(await b.getAttribute('data-fin'));
  expect(fin - ini).toBe(40);

  // 1.2 px por min: 36 px = 30 min antes.
  await arrastrar(page, b, -36);
  await expect(b).toHaveAttribute('data-ini', String(ini - 30));
  // Hacia el futuro no se puede: regresa.
  await arrastrar(page, b, 120);
  await expect(page.locator('#toast')).toContainText('después de ahora');
  await expect(b).toHaveAttribute('data-ini', String(ini - 30));
  expect(errores).toEqual([]);
});

// El horario hasta arriba (6:00) y quieto: como si David lo movió,
// ya no se recorre solo a "ahora".
async function horarioArriba(page) {
  await esperarNube(page, 'ok');
  await page.locator('#horario-caja').evaluate((c) => {
    c.dispatchEvent(new WheelEvent('wheel'));
    c.scrollTop = 0;
  });
}

test('compu: arrastrar entre backlog, día y horario', async ({ browser }) => {
  const errores = [];
  const { page } = await abrir(browser, 'Compu', 'hor5', errores, COMPU);
  await agregar(page, 'Revisar planos');
  // En la compu se ven lista y horario a la vez (sin el botón).
  await expect(page.locator('#horario')).toBeVisible();
  await expect(page.locator('#vistas')).toBeHidden();
  // Compu ancha: el backlog fijo a la izquierda (sin botón Backlog).
  await expect(page.locator('#lado')).toBeVisible();
  await expect(page.locator('#dias [data-valor="backlog"]')).toBeHidden();
  await page.fill('#txt-lado', 'Pulir mesa');
  await page.click('#cats-lado [data-cat="Otros"]');
  await page.press('#txt-lado', 'Enter');
  const lado = page.locator('#lista-lado li[data-nombre="Pulir mesa"]');
  await expect(lado).toHaveCount(1);

  // Backlog → día: se arrastra a la columna del día (ya guardada, para
  // que no se redibuje justo al agarrarla).
  await esperarNube(page, 'ok');
  await lado.dragTo(page.locator('#lista'));
  await expect(lado).toHaveCount(0);
  await expect(fila(page, 'Pulir mesa')).toHaveCount(1);

  // Día → horario a las 10:00: pregunta la duración.
  await horarioArriba(page);
  await fila(page, 'Revisar planos').dragTo(page.locator('#horario-caja'), {
    targetPosition: { x: 150, y: 1 + 8 + (600 - 360) * 1.2 },
  });
  await expect(page.locator('#duracion')).toBeVisible();
  await page.click('#dur-opciones [data-min="45"]');
  await expect(page.locator('#duracion')).toBeHidden();
  const bloque = page.locator(
    '#horario-bloques .bloque[data-nombre="Revisar planos"]');
  await expect(bloque.locator('.b-hora')).toHaveText('10:00–10:45');
  await expect(fila(page, 'Revisar planos').locator('.meta'))
    .toContainText('10:00 · 45 min');

  // Con duración ya no pregunta: del horario a las 11:30.
  await horarioArriba(page);
  await bloque.dragTo(page.locator('#horario-caja'), {
    sourcePosition: { x: 20, y: 5 },
    targetPosition: { x: 150, y: 1 + 8 + 5 + (690 - 360) * 1.2 },
  });
  await expect(bloque.locator('.b-hora')).toHaveText('11:30–12:15');
  await expect(page.locator('#duracion')).toBeHidden();

  // Horario → backlog.
  // (arriba del backlog: ahora crece con la página)
  await bloque.dragTo(page.locator('#lado'), {
    targetPosition: { x: 60, y: 20 },
  });
  await expect(page.locator(
    '#lista-lado li[data-nombre="Revisar planos"]')).toHaveCount(1);
  await expect(fila(page, 'Revisar planos')).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('ocultar las hechas (se recuerda)', async ({ browser }) => {
  const errores = [];
  const { page } = await abrir(browser, 'iPhone', 'hor6', errores, IPHONE);
  await agregar(page, 'Lijar');
  await agregar(page, 'Barnizar');
  await expect(page.locator('#btn-hechas')).toBeHidden();
  await fila(page, 'Lijar').locator('.palomita').click();
  await expect(page.locator('#btn-hechas')).toHaveText('Ocultar hechas (1)');
  await page.click('#btn-hechas');
  await expect(fila(page, 'Lijar')).toHaveCount(0);
  await expect(fila(page, 'Barnizar')).toHaveCount(1);
  await expect(page.locator('#btn-hechas')).toHaveText('Mostrar hechas (1)');
  await page.reload();
  await expect(fila(page, 'Barnizar')).toHaveCount(1);
  await expect(fila(page, 'Lijar')).toHaveCount(0);
  await page.click('#btn-hechas');
  await expect(fila(page, 'Lijar')).toHaveCount(1);
  expect(errores).toEqual([]);
});

test('horario: cada bloque del color de su categoría y su nombre a la derecha', async ({
  browser,
}) => {
  const errores = [];
  const { page } = await abrir(browser, 'iPhone', 'hor-cat', errores, IPHONE);
  await agregar(page, 'Cotizar cocina');
  await editar(page, 'Cotizar cocina');
  await ponerCategoria(page, 'PICUM – Clientes');
  await page.fill('#ed-hora', '09:00');
  await page.fill('#ed-duracion', '60');
  await guardarEditor(page);
  await agregar(page, 'Sin nada');
  // Se le quita "Otros" en el editor: queda sin categoría.
  await editar(page, 'Sin nada');
  await page.click('#ed-categorias [data-cat="Otros"]');
  await guardarEditor(page);
  await ponerHora(page, 'Sin nada', '11:00', 60);
  await verComo(page, 'horario');
  const b = bloque(page, 'Cotizar cocina');
  await expect(b.locator('.b-cat')).toHaveText('PICUM – Clientes');
  await expect(b).toHaveClass(/con-cat/);
  const c = await b.evaluate((x) => x.style.getPropertyValue('--cat'));
  expect(c).toMatch(/^#[0-9a-f]{6}$/);
  // Sin categoría: ni color ni etiqueta.
  await expect(bloque(page, 'Sin nada').locator('.b-cat')).toHaveCount(0);
  await expect(bloque(page, 'Sin nada')).not.toHaveClass(/con-cat/);
  expect(errores).toEqual([]);
});

test('lista del día: orilla del color de su categoría y su nombre', async ({
  browser,
}) => {
  const errores = [];
  const { page } = await abrir(browser, 'iPhone', 'lista-cat', errores, IPHONE);
  await agregar(page, 'Cotizar baño');
  await editar(page, 'Cotizar baño');
  await ponerCategoria(page, 'PICUM – Clientes');
  await guardarEditor(page);
  await agregar(page, 'Sin nada');
  // Se le quita "Otros" en el editor: queda sin categoría.
  await editar(page, 'Sin nada');
  await page.click('#ed-categorias [data-cat="Otros"]');
  await guardarEditor(page);
  await verComo(page, 'lista');
  const f = fila(page, 'Cotizar baño');
  await expect(f.locator('.f-cat')).toHaveText('PICUM – Clientes');
  await expect(f).toHaveClass(/con-cat/);
  const c = await f.evaluate((x) => x.style.getPropertyValue('--cat'));
  expect(c).toMatch(/^#[0-9a-f]{6}$/);
  await expect(fila(page, 'Sin nada').locator('.f-cat')).toHaveCount(0);
  await expect(fila(page, 'Sin nada')).not.toHaveClass(/con-cat/);
  expect(errores).toEqual([]);
});
