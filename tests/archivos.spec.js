// Revisa que el caché bust (?v=N) y el service worker estén completos.
import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
import { archivosApp } from '../herramientas/archivos.mjs';
import { VERSION } from './ayuda.js';

const leer = (f) => readFileSync(f, 'utf8');
const app = archivosApp();
const js = app.filter((f) => f.endsWith('.js'));

test('todos los ?v= son la versión actual', () => {
  for (const f of ['index.html', 'sw.js', ...app]) {
    for (const [, n] of leer(f).matchAll(/\?v=(\d+)/g)) {
      expect(Number(n), f).toBe(VERSION);
    }
  }
  expect(leer('sw.js')).toContain(`const VERSION = ${VERSION};`);
});

test('todos los import locales llevan ?v= y existen', () => {
  for (const f of js) {
    for (const [, ruta] of leer(f).matchAll(/from '(\.[^']+)'/g)) {
      expect(ruta, f).toMatch(/\?v=\d+$/);
      const destino = new URL(ruta.split('?')[0], `file:///r/${f}`);
      expect(existsSync(destino.pathname.slice(3)), ruta).toBe(true);
    }
  }
});

test('el service worker guarda todos los archivos', () => {
  const sw = leer('sw.js');
  for (const f of app) expect(sw, f).toContain(`'${f}?v=${VERSION}'`);
});

test('index.html carga todos los css', () => {
  const html = leer('index.html');
  for (const f of app.filter((x) => x.endsWith('.css'))) {
    expect(html, f).toContain(`${f}?v=${VERSION}`);
  }
});

test('el manifest es válido y sus íconos existen', () => {
  const m = JSON.parse(leer('manifest.webmanifest'));
  expect(m.display).toBe('standalone');
  for (const i of m.icons) expect(existsSync(i.src), i.src).toBe(true);
});
