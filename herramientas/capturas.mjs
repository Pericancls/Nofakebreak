// Capturas de pantalla para revisar a ojo (iPhone y compu).
// Uso: npx firebase emulators:exec --only firestore,auth
//        --project demo-nofakebreak "node herramientas/capturas.mjs"
// Salen en test-results/capturas/ (no se suben al repo).
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { hoy, sumarDias } from '../js/util/fechas.js';

const SALIDA = 'test-results/capturas';
const VERSION = (await import('../js/version.js')).VERSION;
mkdirSync(SALIDA, { recursive: true });
const servidor = spawn(process.execPath, ['tests/servidor.mjs']);
await new Promise((ok) => setTimeout(ok, 800));

async function entrar(page) {
  await page.goto('http://localhost:5173/?emu&semilla');
  await page.waitForSelector('#entrada:not([hidden])');
  await page.evaluate(async (v) => {
    const { auth } = await import(`/js/nucleo/firebase.js?v=${v}`);
    const m = await import(
      'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js');
    const token = JSON.stringify({ sub: 'capturas', email: 'david@prueba.mx' });
    await m.signInWithCredential(auth, m.GoogleAuthProvider.credential(token));
  }, VERSION);
  await page.waitForSelector('#app:not([hidden])');
}

async function agregar(page, nombre, rapida = false) {
  if (rapida) await page.click('#btn-rapida');
  await page.fill('#txt-nueva', nombre);
  await page.press('#txt-nueva', 'Enter');
}

const navegador = await chromium.launch();
const tamanos = {
  iphone: [393, 852], ipad: [1180, 820], compu: [1400, 900],
};
let primero = true;
for (const [nombre, [width, height]] of Object.entries(tamanos)) {
  const page = await navegador.newPage({ viewport: { width, height } });
  await entrar(page);
  if (primero) {
    primero = false;
    await agregar(page, 'Cotizar cocina de la Sra. López');
    await agregar(page, 'Pagar luz', true);
    await agregar(page, 'Traslado a obra Polanco');
    await agregar(page, 'Leer artículo maestría');
    await page.click('#lista .fila:nth-child(2) .palomita');
    await page.click('#dias [data-valor="' + sumarDias(hoy(), 2) + '"]');
    await agregar(page, 'Entregar avance tesis');
    await page.click(`#dias [data-valor="${hoy()}"]`);
    // Cronómetro: un botón rápido y una actividad corriendo.
    await page.click('#rapidos [data-id="rapido-descanso"]');
    await page.click('#lista li[data-nombre="Leer artículo maestría"] button.play');
  }
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SALIDA}/${nombre}-plan.png` });
  await page.screenshot({
    path: `${SALIDA}/${nombre}-plan-completa.png`, fullPage: true,
  });
  await page.click('#lista .fila:first-child .frente');
  await page.click('#ed-agregar-paso');
  await page.keyboard.type('Abrir plano');
  await page.selectOption('#ed-repetir', 'semana');
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SALIDA}/${nombre}-editor.png` });
  await page.click('#ed-cancelar');
  // Deslizando a medias para ver el fondo.
  const caja = await page.locator('#lista .fila:first-child .frente').boundingBox();
  await page.mouse.move(caja.x + 50, caja.y + 20);
  await page.mouse.down();
  await page.mouse.move(caja.x + 90, caja.y + 20);
  await page.mouse.move(caja.x + 160, caja.y + 20);
  await page.screenshot({ path: `${SALIDA}/${nombre}-deslizar.png` });
  if (nombre === 'compu') {
    // Compu: se arrastra al horario (sombra con la hora) y pregunta
    // la duración.
    const h = await page.locator('#horario-caja').boundingBox();
    for (let i = 1; i <= 5; i++) {
      await page.mouse.move(h.x + h.width / 2, h.y + (h.height * i) / 10);
    }
    await page.screenshot({ path: `${SALIDA}/${nombre}-soltar.png` });
    await page.mouse.up();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${SALIDA}/${nombre}-duracion.png` });
    if (await page.locator('#duracion').isVisible()) {
      await page.keyboard.press('Escape');
    }
  } else {
    await page.mouse.up();
  }
  await page.waitForTimeout(600);
  // Horario de hoy y backlog por categoría.
  // En la compu ya se ven los dos (no hay botón Lista/Horario).
  const conBoton = await page.locator('#vistas').isVisible();
  if (conBoton) await page.click('#vistas [data-vista="horario"]');
  if (primero === false && nombre === 'iphone') {
    await page.click('#horario-rapidos [data-id="rapido-comida"]');
  }
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SALIDA}/${nombre}-horario.png` });
  // En la compu ancha el backlog ya está a la izquierda.
  if (await page.locator('#dias [data-valor="backlog"]').isVisible()) {
    await page.click('#dias [data-valor="backlog"]');
  }
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SALIDA}/${nombre}-backlog.png` });
  await page.click(`#dias [data-valor="${hoy()}"]`);
  if (conBoton) await page.click('#vistas [data-vista="lista"]');
  // Registro y Semana (con un bloque de ayer para que se vea algo).
  await page.evaluate(async (v) => {
    const { guardar } = await import(`/js/nucleo/datos.js?v=${v}`);
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const t = (h, m) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime();
    guardar('bloques', 'cap-1', { actividad: 'x', nombre: 'Ejercicio', inicio: t(7, 0), fin: t(7, 50) });
    guardar('bloques', 'cap-2', { actividad: 'y', nombre: 'Cotizar cocina', inicio: t(9, 10), fin: t(11, 0) });
    guardar('bloques', 'cap-3', { actividad: 'z', nombre: 'Tesis', inicio: t(21, 0), fin: t(23, 20) });
    guardar('bloques', 'cap-4', { actividad: 'y', nombre: 'Cotizar cocina', inicio: t(16, 0), fin: t(17, 15) });
    guardar('bloques', 'cap-5', { actividad: 'w', nombre: 'Comida', inicio: t(14, 0), fin: t(14, 45) });
  }, VERSION);
  await page.click('#pantallas [data-pantalla="registro"]');
  const d = new Date();
  d.setDate(d.getDate() - 1);
  if (d.getDate() > new Date().getDate()) await page.click('#reg-antes');
  await page.click(`#reg-cal [data-fecha="${sumarDias(hoy(), -1)}"]`);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SALIDA}/${nombre}-registro.png`, fullPage: true });
  await page.click('#pantallas [data-pantalla="semana"]');
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SALIDA}/${nombre}-semana.png`, fullPage: true });
  await page.click('#pantallas [data-pantalla="planear"]');
}
await navegador.close();
servidor.kill();
console.log(`Capturas en ${SALIDA}/`);
