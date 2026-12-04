// Utilidades para las pruebas (emuladores de Firebase en 127.0.0.1).
import { expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

export const VERSION = Number(
  readFileSync('js/version.js', 'utf8').match(/VERSION = (\d+)/)[1]);

const SDK = 'https://www.gstatic.com/firebasejs/13.4.0';
const REST = 'http://127.0.0.1:8080/v1/projects/demo-nofakebreak'
  + '/databases/(default)/documents';

export const IPHONE = { width: 393, height: 852 };
export const COMPU = { width: 1400, height: 900 };

// Avisos normales cuando la prueba apaga el internet a propósito.
// Cualquier otro error en consola hace fallar la prueba.
const ESPERADOS_SIN_RED = [
  'net::ERR_INTERNET_DISCONNECTED',
  'Could not reach Cloud Firestore backend',
];
const esperado = (texto) => ESPERADOS_SIN_RED.some((t) => texto.includes(t));

// Abre la app en un "dispositivo" nuevo y entra como `sub`.
export async function abrir(browser, nombre, sub, errores, viewport) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  page.on('console', (m) => {
    if (m.type() !== 'error' || esperado(m.text())) return;
    errores.push(`${nombre}: ${m.text()}`);
  });
  page.on('pageerror', (e) => errores.push(`${nombre}: ${e.message}`));
  await page.goto('/?emu');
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
  const { auth } = await import(`/js/firebase.js?v=${v}`);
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

export async function agregar(page, nombre) {
  await page.fill('#txt-nueva', nombre);
  await page.press('#txt-nueva', 'Enter');
  await expect(fila(page, nombre)).toHaveCount(1);
}

export async function renombrar(page, de, a) {
  const input = fila(page, de).locator('.nombre');
  await input.fill(a);
  await input.press('Enter');
  await expect(fila(page, a)).toHaveCount(1);
}

export async function borrarFila(page, nombre) {
  await fila(page, nombre).locator('.borrar').click();
  await expect(fila(page, nombre)).toHaveCount(0);
}

export const nombres = (page) => page.locator('#lista li')
  .evaluateAll((lis) => lis.map((li) => li.dataset.nombre));

// Lo que de verdad hay en el servidor (salta las reglas: "owner").
export async function enServidor(uid) {
  const url = `${REST}/v2/${uid}/actividades?pageSize=100`;
  const r = await fetch(url, { headers: { Authorization: 'Bearer owner' } });
  const { documents = [] } = await r.json();
  return documents.map((d) => ({
    nombre: d.fields.nombre?.stringValue,
    borrado: d.fields.borrado?.booleanValue ?? false,
    creado: Number(d.fields.creado?.integerValue ?? 0),
  })).sort((a, b) => a.creado - b.creado);
}

export async function nombresEnServidor(uid) {
  const docs = await enServidor(uid);
  return docs.filter((d) => !d.borrado).map((d) => d.nombre);
}
