// Robot del calendario (robot/calendario.mjs) contra el emulador y un
// GitHub falso: ver robot/prueba-calendario.mjs.
import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';

test('robot del calendario: crea el gist, no repite, actualiza', () => {
  const salida = execFileSync(process.execPath, ['robot/prueba-calendario.mjs'],
    { encoding: 'utf8', timeout: 60_000 });
  expect(salida).toContain('OK: robot del calendario');
});
