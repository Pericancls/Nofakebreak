// Revisa que el caché bust (?v=N) y el service worker estén completos.
import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { VERSION } from './ayuda.js';

const leer = (f) => readFileSync(f, 'utf8');
const js = readdirSync('js').map((f) => `js/${f}`);

test('todos los ?v= son la versión actual', () => {
  for (const f of ['index.html', 'sw.js', ...js]) {
    for (const [, n] of leer(f).matchAll(/\?v=(\d+)/g)) {
      expect(Number(n), f).toBe(VERSION);
    }
  }
  expect(leer('sw.js')).toContain(`const VERSION = ${VERSION};`);
});

test('todos los import locales llevan ?v=', () => {
  for (const f of js) {
    for (const [, ruta] of leer(f).matchAll(/from '(\.[^']+)'/g)) {
      expect(ruta, f).toMatch(/\?v=\d+$/);
    }
  }
});

test('el service worker guarda todos los archivos', () => {
  const sw = leer('sw.js');
  for (const f of [...js, 'css/app.css']) {
    expect(sw, f).toContain(`'${f}?v=${VERSION}'`);
  }
});

test('el manifest es válido y sus íconos existen', () => {
  const m = JSON.parse(leer('manifest.webmanifest'));
  expect(m.display).toBe('standalone');
  for (const i of m.icons) expect(existsSync(i.src), i.src).toBe(true);
});
