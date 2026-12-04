// Prueba del robot contra el emulador de Firestore:
//   npx firebase emulators:exec --only firestore --project
//     demo-nofakebreak "node robot/prueba.mjs"
// Siembra un usuario con una actividad en 20 min, corre el robot y
// revisa que anotó el aviso (el envío falla: el dispositivo es falso).
import admin from 'firebase-admin';
import { execFileSync } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';
import { aTexto } from '../js/util/fechas.js';

admin.initializeApp({ projectId: 'demo-nofakebreak' });
const db = admin.firestore();
const base = db.collection('v2').doc('robot-prueba');
const ahora = new Date();
const en20 = new Date(ahora.getTime() + 20 * 60_000);
const hora = `${en20.getHours()}:${String(en20.getMinutes()).padStart(2, '0')}`;
const jwk = (k) => k.export({ format: 'jwk' });
const cliente = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
const c = jwk(cliente.privateKey);
const p256dh = Buffer.concat([Buffer.from([4]), Buffer.from(c.x, 'base64url'),
  Buffer.from(c.y, 'base64url')]).toString('base64url');
await base.collection('suscripciones').doc('s1').set({
  endpoint: 'http://127.0.0.1:9/push', p256dh,
  auth: Buffer.alloc(16, 1).toString('base64url'),
});
await base.collection('actividades').doc('a1').set({
  nombre: 'Prueba robot', fecha: aTexto(en20), hora, orden: 1,
});
const vapid = jwk(generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).privateKey).d;
const salida = execFileSync(process.execPath, ['robot/avisos.mjs'], {
  env: { ...process.env, VAPID_PRIVATE: vapid }, encoding: 'utf8',
});
console.log(salida);
const avisos = (await base.collection('avisos').get()).docs.map((d) => d.id);
const esperado = `hora_a1_${hora}`;
if (!avisos.includes(esperado)) {
  console.error(`FALLÓ: esperaba ${esperado}, hay ${avisos}`);
  process.exit(1);
}
console.log('OK: el robot anotó', esperado);
