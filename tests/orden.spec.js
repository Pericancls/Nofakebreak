// Reordenar la lista del día: en la compu arrastrando con el mouse; en
// el iPhone dejando presionada la fila. El lugar en la lista le da su
// hora en el horario (las 🔒 no se mueven).
import { test, expect } from '@playwright/test';
import {
  abrir, agregar, fila, editar, guardarEditor, esperarNube, nombres,
  elegirDia, IPHONE, COMPU, IPAD, VERSION, ponerCategoria,
} from './ayuda.js';
import { hoy, sumarDias } from '../js/util/fechas.js';

async function conHora(page, nombre, hora) {
  await editar(page, nombre);
  await page.fill('#ed-hora', hora);
  await guardarEditor(page);
}

test('compu: arrastrar para reordenar; el lugar le da su hora; 🔒 no', async ({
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

  // La de hora también: abajo de B toma la hora en que acaba B.
  await esperarNube(page, 'ok');
  await fila(page, 'Junta').dragTo(fila(page, 'B'), {
    targetPosition: { x: 40, y: 40 },
  });
  await expect(page.locator('#toast')).toContainText('Junta ·');
  await expect.poll(() => nombres(page)).toEqual(['C', 'A', 'B', 'Junta']);
  await expect(fila(page, 'Junta').locator('.meta'))
    .not.toContainText('06:00');

  // Con 🔒 candado no se mueve en la lista.
  await editar(page, 'A');
  await page.check('#ed-candado');
  await page.fill('#ed-hora', '23:00');
  await guardarEditor(page);
  await expect.poll(() => nombres(page)).toEqual(['C', 'B', 'Junta', 'A']);
  await esperarNube(page, 'ok');
  await fila(page, 'A').dragTo(fila(page, 'C'), {
    targetPosition: { x: 40, y: 5 },
  });
  await expect(page.locator('#toast')).toContainText('candado');
  await expect.poll(() => nombres(page)).toEqual(['C', 'B', 'Junta', 'A']);

  // Se queda así al volver a abrir.
  await esperarNube(page, 'ok');
  await page.reload();
  await expect.poll(() => nombres(page)).toEqual(['C', 'B', 'Junta', 'A']);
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
  await page.click('#cats-lado [data-cat="Otros"]');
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
  await ponerCategoria(page, cat);
  await guardarEditor(page);
}

test('compu: arrastrar en el backlog a otra categoría', async ({
  browser,
}) => {
  const errores = [];
  const { page } = await abrir(browser, 'Compu', 'ord4', errores, COMPU);
  for (const n of ['Mesa', 'Silla']) {
    await page.fill('#txt-lado', n);
    await page.click('#cats-lado [data-cat="Otros"]');
    await page.press('#txt-lado', 'Enter');
  }
  await categoria(page, '#lista-lado', 'Mesa', 'Taller');
  await expect.poll(() => grupos(page, '#lista-lado'))
    .toEqual(['Taller · 1', 'Otros · 1']);

  // Silla sobre el título "Taller": queda primera de Taller.
  await esperarNube(page, 'ok');
  await page.locator('#lista-lado li[data-nombre="Silla"]')
    .dragTo(page.locator('#lista-lado .grupo').first());
  await expect.poll(() => grupos(page, '#lista-lado'))
    .toEqual(['Taller · 2', 'Otros · 0']);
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
    .toEqual(['Compras · 1', 'Otros · 1']);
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
  await expect.poll(() => grupos(page, '#lista'))
    .toEqual(['Compras · 2', 'Otros · 0']);
  await expect.poll(() => nombres(page)).toEqual(['Lija', 'Clavos']);
  expect(errores).toEqual([]);
});

test('compu: backlog largo sin barra propia; arrastrar recorre la página', async ({
  browser,
}) => {
  const errores = [];
  const { page } = await abrir(browser, 'Compu', 'ord6', errores, COMPU);
  // Backlog largo: Arriba (3), Medio (20) y Abajo (1).
  await page.evaluate(async (v) => {
    const { guardar } = await import(`/js/nucleo/datos.js?v=${v}`);
    const una = (id, categoria, n) => guardar('actividades', id, {
      nombre: id, fecha: null, hecha: false, categoria, pasos: [],
      movidas: 0, creado: n, orden: n,
    });
    for (let i = 1; i <= 3; i++) una(`A${i}`, 'Arriba', i);
    for (let i = 1; i <= 20; i++) una(`M${i}`, 'Medio', 10 + i);
    una('Z', 'Abajo', 100);
  }, VERSION);
  await expect.poll(() => grupos(page, '#lista-lado'))
    .toEqual(['Arriba · 3', 'Medio · 20', 'Abajo · 1']);
  // El backlog no tiene barra propia: crece con la página.
  const lado = page.locator('#lado');
  expect(await lado.evaluate((l) => l.scrollHeight - l.clientHeight)).toBe(0);
  await esperarNube(page, 'ok');

  // Z (hasta abajo) se arrastra hacia arriba: la página se recorre sola.
  const z = page.locator('#lista-lado li[data-nombre="Z"]');
  await z.scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(300);
  const caja = await z.boundingBox();
  await page.mouse.move(caja.x + 60, caja.y + 20);
  await page.mouse.down();
  await page.mouse.move(caja.x + 60, caja.y + 40);
  await page.mouse.move(caja.x + 60, 300);
  await page.mouse.move(caja.x + 60, 10);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  const titulo = await page.locator('#lista-lado .grupo').first().boundingBox();
  await page.mouse.move(titulo.x + 40, titulo.y + titulo.height / 2);
  await page.mouse.up();
  // "Abajo" se vació pero su sección se queda (para soltar ahí).
  await expect.poll(() => grupos(page, '#lista-lado'))
    .toEqual(['Arriba · 4', 'Medio · 20', 'Abajo · 0']);
  expect(errores).toEqual([]);
});

test('★ en el backlog: para esta semana, sube en su categoría', async ({
  browser,
}) => {
  const errores = [];
  const { page } = await abrir(browser, 'iPhone', 'ord7', errores, IPHONE);
  await page.click('#dias [data-valor="backlog"]');
  for (const n of ['Lija', 'Clavos', 'Tornillos']) await agregar(page, n);
  await expect.poll(() => nombres(page))
    .toEqual(['Lija', 'Clavos', 'Tornillos']);
  const estrella = (n) => fila(page, n).locator('button.estrella');
  await expect(estrella('Tornillos')).toHaveAttribute('aria-pressed', 'false');
  await estrella('Tornillos').click();
  await expect(estrella('Tornillos')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => nombres(page))
    .toEqual(['Tornillos', 'Lija', 'Clavos']);
  // Picar la ★ no abre el editor.
  await expect(page.locator('#editor')).toBeHidden();
  // Quitarla: regresa a su lugar.
  await estrella('Tornillos').click();
  await expect.poll(() => nombres(page))
    .toEqual(['Lija', 'Clavos', 'Tornillos']);
  // En el día no sale la estrella.
  await page.locator('#dias .dia').first().click();
  await agregar(page, 'Cortar');
  await expect(fila(page, 'Cortar').locator('button.estrella')).toHaveCount(0);
  expect(errores).toEqual([]);
});

test('filtro ★ Semana: el backlog solo con las de la estrella', async ({
  browser,
}) => {
  const errores = [];
  const { page } = await abrir(browser, 'iPhone', 'ord8', errores, IPHONE);
  await page.click('#dias [data-valor="backlog"]');
  for (const n of ['Lija', 'Clavos']) await agregar(page, n);
  await fila(page, 'Clavos').locator('button.estrella').click();
  const filtro = page.locator('#semana-dia');
  await expect(filtro).toHaveText('★ Semana · 1');
  await filtro.click();
  await expect(filtro).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => nombres(page)).toEqual(['Clavos']);
  // Lo nuevo con el filtro prendido ya lleva ★.
  await agregar(page, 'Barniz');
  await expect.poll(() => nombres(page)).toEqual(['Clavos', 'Barniz']);
  await expect(filtro).toHaveText('★ Semana · 2');
  // Se recuerda al volver a abrir; apagarlo muestra todas.
  await esperarNube(page, 'ok');
  await page.reload();
  await page.click('#dias [data-valor="backlog"]');
  await expect.poll(() => nombres(page)).toEqual(['Clavos', 'Barniz']);
  await page.click('#semana-dia');
  await expect.poll(() => nombres(page))
    .toEqual(['Clavos', 'Barniz', 'Lija']);
  expect(errores).toEqual([]);
});

test('compu: filtro ★ Semana en el backlog de la izquierda', async ({
  browser,
}) => {
  const errores = [];
  const { page } = await abrir(browser, 'Compu', 'ord9', errores, COMPU);
  for (const n of ['Mesa', 'Silla']) {
    await page.fill('#txt-lado', n);
    await page.click('#cats-lado [data-cat="Otros"]');
    await page.press('#txt-lado', 'Enter');
  }
  await page.locator('#lista-lado li[data-nombre="Silla"] button.estrella')
    .click();
  await page.click('#lado .filtro-semana');
  await expect.poll(() => enLista(page, '#lista-lado')).toEqual(['Silla']);
  await expect(page.locator('#lado-titulo')).toHaveText('Backlog · 2');
  expect(errores).toEqual([]);
});

test('iPhone: en otro día (tu plan) el lugar da la hora y recorre', async ({
  browser,
}) => {
  const errores = [];
  const { page } = await abrir(browser, 'iPhone', 'ord-otro', errores, IPHONE);
  const MANANA = sumarDias(hoy(), 1);
  await elegirDia(page, MANANA);
  for (const [n, h, d] of [['Entregar', '09:00', '60'],
    ['Cuentas', '11:00', '60'], ['Finanzas', '16:00', '90']]) {
    await agregar(page, n);
    await editar(page, n);
    await page.fill('#ed-hora', h);
    await page.fill('#ed-duracion', d);
    await guardarEditor(page);
  }
  await expect.poll(() => nombres(page))
    .toEqual(['Entregar', 'Cuentas', 'Finanzas']);
  await esperarNube(page, 'ok');
  // Con el dedo: Finanzas arriba de Cuentas.
  const de = await fila(page, 'Finanzas').locator('.frente').boundingBox();
  const a = await fila(page, 'Cuentas').locator('.frente').boundingBox();
  const x = de.x + de.width / 2;
  const y0 = de.y + de.height / 2;
  await page.mouse.move(x, y0);
  await page.mouse.down();
  await page.waitForTimeout(550);
  for (let i = 1; i <= 8; i++) {
    await page.mouse.move(x, y0 + ((a.y + 5 - y0) * i) / 8);
  }
  await page.mouse.up();
  await expect.poll(() => nombres(page))
    .toEqual(['Entregar', 'Finanzas', 'Cuentas']);
  await expect(fila(page, 'Finanzas').locator('.meta')).toContainText('10:00');
  await expect(fila(page, 'Cuentas').locator('.meta')).toContainText('11:30');
  expect(errores).toEqual([]);
});

test('compu: una 🔁 movida en la lista también se mueve después en el horario', async ({
  browser,
}) => {
  const errores = [];
  const { page } = await abrir(browser, 'Compu', 'ord-rec', errores, COMPU);
  const MANANA = sumarDias(hoy(), 1);
  await elegirDia(page, MANANA);
  for (const n of ['A', 'B', 'Sig']) await agregar(page, n);
  await editar(page, 'Sig');
  await page.selectOption('#ed-repetir', 'semana');
  await page.fill('#ed-hora', '21:20');
  await guardarEditor(page);
  for (const [n, h] of [['A', '20:00'], ['B', '21:30']]) await conHora(page, n, h);
  await esperarNube(page, 'ok');
  const horaDe = (n) => page.locator(`#horario-bloques .bloque[data-nombre="${n}"] .b-hora`);
  // En la lista: abajo de B → solo ese día a las 22:10 (va en `dia`).
  await fila(page, 'Sig').dragTo(fila(page, 'B'), { targetPosition: { x: 40, y: 60 } });
  await expect(horaDe('Sig')).toHaveText(/^22:10–/);
  await esperarNube(page, 'ok');
  // Como las que dejó el reset viejo: ese día también con duración.
  await page.evaluate(async ([v, f]) => {
    const est = await import(`/js/plan/estado.js?v=${v}`);
    const { delDia } = await import(`/js/plan/listas.js?v=${v}`);
    const { ponerDelDia } = await import(`/js/plan/acciones.js?v=${v}`);
    const { hoy } = await import(`/js/util/fechas.js?v=${v}`);
    const it = delDia(f, est.leer(), hoy()).find((i) => i.nombre === 'Sig');
    ponerDelDia(it, { duracion: 30 });
  }, [VERSION, MANANA]);
  await expect(horaDe('Sig')).toHaveText('22:10–22:40');
  await esperarNube(page, 'ok');
  // Luego en el horario (como soltar el bloque a las 19:00): la serie
  // cambia y el 22:10 de ese día se quita, no se queda pegado.
  await page.evaluate(async ([v, f]) => {
    const est = await import(`/js/plan/estado.js?v=${v}`);
    const { delDia } = await import(`/js/plan/listas.js?v=${v}`);
    const { ponerHora } = await import(`/js/plan/acciones.js?v=${v}`);
    const { hoy } = await import(`/js/util/fechas.js?v=${v}`);
    const it = delDia(f, est.leer(), hoy()).find((i) => i.nombre === 'Sig');
    ponerHora(it, it.fecha, '19:00');
  }, [VERSION, MANANA]);
  await expect(horaDe('Sig')).toHaveText('19:00–19:30');
  await esperarNube(page, 'ok');
  expect(errores).toEqual([]);
});
