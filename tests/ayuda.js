// Utilidades para las pruebas (emuladores de Firebase en 127.0.0.1).
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

export const VERSION = Number(
  readFileSync('js/version.js', 'utf8').match(/VERSION = (\d+)/)[1]);

const SDK = 'https://www.gstatic.com/firebasejs/13.4.0';
const REST = 'http://127.0.0.1:8080/v1/projects/demo-nofakebreak'
  + '/databases/(default)/documents';

export const IPHONE = { width: 393, height: 852 };
export const COMPU = { width: 1400, height: 900 };
// iPad horizontal (con pantalla táctil).
export const IPAD = { width: 1180, height: 820, tactil: true };

// Avisos normales cuando la prueba apaga el internet a propósito.
// Cualquier otro error en consola hace fallar la prueba.
const ESPERADOS_SIN_RED = [
  'net::ERR_INTERNET_DISCONNECTED',
  'Could not reach Cloud Firestore backend',
];
const esperado = (texto) => ESPERADOS_SIN_RED.some((t) => texto.includes(t));

// Cada prueba usa su propia cuenta (también al repetirla).
const corrida = Date.now().toString(36);
const cuentas = new Map();
function cuentaUnica(sub, testInfo) {
  const clave = `${sub}-${testInfo?.repeatEachIndex ?? 0}`;
  if (!cuentas.has(clave)) cuentas.set(clave, `${clave}-${corrida}`);
  return cuentas.get(clave);
}

// Abre la app en un "dispositivo" nuevo y entra como `sub`.
// Dos "dispositivos" con el mismo `sub` son la misma cuenta.
export async function abrir(browser, nombre, sub, errores, viewport,
  ruta = '/?emu') {
  sub = cuentaUnica(sub, test.info());
  const { tactil = false, ...tam } = viewport;
  const ctx = await browser.newContext({ viewport: tam, hasTouch: tactil });
  // Callados: la voz ("se acabó el tiempo de…") sonaba en la compu.
  await ctx.addInitScript(() => {
    if (window.speechSynthesis) window.speechSynthesis.speak = () => {};
  });
  const page = await ctx.newPage();
  page.on('console', (m) => {
    if (m.type() !== 'error' || esperado(m.text())) return;
    errores.push(`${nombre}: ${m.text()}`);
  });
  page.on('pageerror', (e) => errores.push(`${nombre}: ${e.message}`));
  await page.goto(ruta);
  await expect(page.locator('#entrada')).toBeVisible();
  await expect(page.locator('#version')).toHaveText(`v${VERSION}`);
  const uid = await page.evaluate(entrarComoPrueba, { v: VERSION, sub, SDK });
  await expect(page.locator('#app')).toBeVisible();
  await esperarNube(page, 'ok');
  return { ctx, page, uid };
}

// Corre dentro de la página: login con una cuenta falsa de Google
// en el emulador (mismo módulo que usa la app, por eso el ?v=).
async function entrarComoPrueba({ v, sub, SDK }) {
  const { auth } = await import(`/js/nucleo/firebase.js?v=${v}`);
  const m = await import(`${SDK}/firebase-auth.js`);
  const token = JSON.stringify({
    sub, email: `${sub}@prueba.mx`, email_verified: true,
  });
  const cred = m.GoogleAuthProvider.credential(token);
  const r = await m.signInWithCredential(auth, cred);
  return r.user.uid;
}

export const esperarNube = (page, estado) =>
  expect(page.locator('#nube')).toHaveAttribute('data-estado', estado);

export const fila = (page, nombre) =>
  page.locator(`#lista li[data-nombre="${nombre}"]`);

// Sin categoría no se puede: por defecto toca "Otros".
export async function agregar(page, nombre, cat = 'Otros') {
  await page.fill('#txt-nueva', nombre);
  await page.click(`#cats-nueva [data-cat="${cat}"]`);
  await page.press('#txt-nueva', 'Enter');
  await expect(fila(page, nombre)).toHaveCount(1);
}

// Abre el editor de una fila.
export async function editar(page, nombre) {
  await fila(page, nombre).locator('.frente').click();
  await expect(page.locator('#editor')).toBeVisible();
}

// En el editor: toca su casilla o, si no existe, "+ Nueva" y la escribe.
export async function ponerCategoria(page, cat) {
  const chip = page.locator(`#ed-categorias [data-cat="${cat}"]`);
  if (await chip.count()) {
    if (await chip.getAttribute('aria-pressed') !== 'true') await chip.click();
    return;
  }
  await page.click('#ed-cat-nueva');
  await page.fill('#ed-categoria', cat);
}

export async function guardarEditor(page) {
  await page.click('#ed-form button[type=submit]');
  await expect(page.locator('#editor')).toBeHidden();
}

export async function renombrar(page, de, a) {
  await editar(page, de);
  await page.fill('#ed-nombre', a);
  await guardarEditor(page);
  await expect(fila(page, a)).toHaveCount(1);
}

export async function borrarFila(page, nombre) {
  await editar(page, nombre);
  await page.click('#ed-borrar');
  await expect(fila(page, nombre)).toHaveCount(0);
}

// Desliza una fila con el mouse (dx > 0 derecha, < 0 izquierda).
export async function deslizar(page, nombre, dx, lista = '#lista') {
  // La fila se redibuja cuando el servidor confirma; reintenta.
  const frente = page.locator(`${lista} li[data-nombre="${nombre}"] .frente`);
  let caja = null;
  for (let i = 0; i < 20 && !caja; i++) {
    await expect(frente).toBeVisible();
    caja = await frente.boundingBox();
  }
  const y = caja.y + caja.height / 2;
  const x = caja.x + caja.width / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(x + (dx * i) / 8, y);
  await page.mouse.up();
}

// Un día de la tira (L–D de la semana que se ve) o, si no está ahí,
// con el 📅.
export async function elegirDia(page, valor) {
  const b = page.locator(`#dias [data-valor="${valor}"]`);
  if (await b.count()) await b.click();
  else await page.fill('#otra-fecha', valor);
}

export const nombres = (page) => page.locator('#lista li.fila')
  .evaluateAll((lis) => lis.map((li) => li.dataset.nombre));

// Lo que de verdad hay en el servidor (salta las reglas: "owner").
export async function enServidor(uid, col = 'actividades') {
  const url = `${REST}/v2/${uid}/${col}?pageSize=100`;
  const r = await fetch(url, { headers: { Authorization: 'Bearer owner' } });
  const { documents = [] } = await r.json();
  return documents.map((d) => ({
    nombre: d.fields.nombre?.stringValue,
    borrado: d.fields.borrado?.booleanValue ?? false,
    fecha: d.fields.fecha?.stringValue ?? null,
    movidas: Number(d.fields.movidas?.integerValue ?? 0),
    hecha: d.fields.hecha?.booleanValue ?? false,
    rec: d.fields.rec?.stringValue ?? null,
    creado: Number(d.fields.creado?.integerValue ?? 0),
  })).sort((a, b) => a.creado - b.creado);
}

export async function nombresEnServidor(uid) {
  const docs = await enServidor(uid);
  return docs.filter((d) => !d.borrado).map((d) => d.nombre);
}

// Bloques del cronómetro en el servidor: [{ nombre, abierto }].
export async function bloquesEnServidor(uid) {
  const url = `${REST}/v2/${uid}/bloques?pageSize=100`;
  const r = await fetch(url, { headers: { Authorization: 'Bearer owner' } });
  const { documents = [] } = await r.json();
  return documents.map((d) => ({
    nombre: d.fields.nombre?.stringValue,
    abierto: !d.fields.fin || 'nullValue' in d.fields.fin,
  }));
}

// Arrastra un bloque con el mouse dy px (arriba < 0 < abajo).
export async function arrastrar(page, loc, dy) {
  const c = await loc.boundingBox();
  const x = c.x + c.width / 2;
  const y = c.y + Math.min(10, c.height / 2);
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) await page.mouse.move(x, y + (dy * i) / 6);
  await page.mouse.up();
  // Justo después de soltar, un clic se ignora (no abre el editor).
  await page.waitForTimeout(450);
}
