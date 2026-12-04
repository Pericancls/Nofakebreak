// Prueba obligatoria antes de publicar (ver PLAN.md → Sincronización):
// dos dispositivos sin internet editando cosas distintas y la misma;
// al reconectar no se pierde nada y gana el cambio más reciente.
import { test, expect } from '@playwright/test';
import {
  abrir, agregar, renombrar, borrarFila, nombres, esperarNube,
  enServidor, nombresEnServidor, IPHONE, COMPU,
} from './ayuda.js';

test('dos dispositivos sin internet: no se pierde nada', async ({
  browser,
}) => {
  const errores = [];
  const iphone = await abrir(browser, 'iPhone', 'sync', errores, IPHONE);
  const compu = await abrir(browser, 'Compu', 'sync', errores, COMPU);
  expect(compu.uid).toBe(iphone.uid);
  const uid = iphone.uid;

  // 1. Con internet: el iPhone crea tres y la compu las ve.
  for (const n of ['Uno', 'Dos', 'Tres']) await agregar(iphone.page, n);
  await expect.poll(() => nombres(compu.page))
    .toEqual(['Uno', 'Dos', 'Tres']);
  await esperarNube(iphone.page, 'ok');

  // 2. Los dos se quedan sin internet y cambian cosas a la vez.
  await iphone.ctx.setOffline(true);
  await compu.ctx.setOffline(true);
  const paso = () => iphone.page.waitForTimeout(30);

  await renombrar(compu.page, 'Uno', 'Uno compu'); // viejo: pierde
  await paso();
  await renombrar(iphone.page, 'Dos', 'Dos iPhone'); // viejo: pierde
  await paso();
  await agregar(iphone.page, 'Nueva iPhone');
  await paso();
  await borrarFila(iphone.page, 'Tres');
  await paso();
  await agregar(compu.page, 'Nueva compu');
  await paso();
  await renombrar(compu.page, 'Dos', 'Dos compu'); // nuevo: gana
  await paso();
  await renombrar(iphone.page, 'Uno', 'Uno iPhone'); // nuevo: gana

  await expect(iphone.page.locator('#nube'))
    .toHaveText('Sin internet · guardado aquí');
  expect(await nombres(iphone.page))
    .toEqual(['Uno iPhone', 'Dos iPhone', 'Nueva iPhone']);
  expect(await nombres(compu.page))
    .toEqual(['Uno compu', 'Dos compu', 'Tres', 'Nueva compu']);
  // Nada llegó al servidor mientras no había internet.
  expect(await nombresEnServidor(uid)).toEqual(['Uno', 'Dos', 'Tres']);

  // 3. Regresa el internet: primero el iPhone, luego la compu.
  //    Así el cambio viejo de la compu ("Uno compu") llega al último
  //    y aun así no le gana al más reciente del iPhone.
  await iphone.ctx.setOffline(false);
  await esperarNube(iphone.page, 'ok');
  await compu.ctx.setOffline(false);
  await esperarNube(compu.page, 'ok');

  const final = ['Uno iPhone', 'Dos compu', 'Nueva iPhone', 'Nueva compu'];
  await expect.poll(() => nombres(iphone.page)).toEqual(final);
  await expect.poll(() => nombres(compu.page)).toEqual(final);
  await expect.poll(() => nombresEnServidor(uid)).toEqual(final);

  // Borrado suave: "Tres" sigue en el servidor con borrado = true.
  const tres = (await enServidor(uid)).find((d) => d.nombre === 'Tres');
  expect(tres?.borrado).toBe(true);

  await iphone.page.waitForTimeout(500);
  expect(errores).toEqual([]);
});
