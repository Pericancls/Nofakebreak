// Prueba del robot del calendario contra el emulador de Firestore y un
// GitHub falso (servidor local). La corre tests/robot.spec.js.
// Revisa: crea el gist la primera vez, no hace nada si nada cambió,
// y actualiza el MISMO gist cuando cambia algo.
import admin from 'firebase-admin';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { aTexto } from '../js/util/fechas.js';

const falla = (m) => { console.error(`FALLÓ: ${m}`); process.exit(1); };

// GitHub falso: guarda los gists en memoria.
const gists = new Map();
const llamadas = [];
const servidor = createServer((req, res) => {
  let cuerpo = '';
  req.on('data', (c) => { cuerpo += c; });
  req.on('end', () => {
    llamadas.push(`${req.method} ${req.url}`);
    const datos = JSON.parse(cuerpo || '{}');
    let id = req.url.split('/')[2];
    if (req.method === 'POST') id = `g${gists.size + 1}`;
    else if (!gists.has(id)) { res.writeHead(404).end('{}'); return; }
    gists.set(id, datos.files['nofakebreak.ics'].content);
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({
      id,
      files: { 'nofakebreak.ics': {
        raw_url: `https://gist.githubusercontent.com/yo/${id}/raw/abc123/nofakebreak.ics`,
      } },
    }));
  });
});
await new Promise((r) => servidor.listen(0, '127.0.0.1', r));
const api = `http://127.0.0.1:${servidor.address().port}`;

admin.initializeApp({ projectId: 'demo-nofakebreak' });
const db = admin.firestore();
const uid = `robot-cal-${Date.now().toString(36)}`;
const base = db.collection('v2').doc(uid);
const hoy = aTexto(new Date());

// Asíncrono: el GitHub falso vive en este mismo proceso.
const correr = () => new Promise((ok, mal) => execFile(process.execPath,
  ['robot/calendario.mjs'], {
    env: { ...process.env, GIST_TOKEN: 'x', GITHUB_API: api, SOLO_UID: uid }, encoding: 'utf8',
  }, (e, salida) => (e ? mal(e) : ok(salida))));
const feedDoc = async () => (await base.collection('calendario').doc('feed').get()).data();

await base.collection('actividades').doc('a1').set({
  nombre: 'Junta PICUM', fecha: hoy, hora: '10:00', duracion: 60, actualizado: 1,
});
// Sin pedirlo: nada.
await correr();
if (gists.size) falla('subió sin que lo pidieran');

await base.collection('calendario').doc('feed').set({ pedido: true, actualizado: 2 });
await correr();
let f = await feedDoc();
if (f?.url !== 'https://gist.githubusercontent.com/yo/g1/raw/nofakebreak.ics') {
  falla(`url: ${f?.url}`);
}
if (!gists.get('g1').includes('SUMMARY:Junta PICUM')) falla('el .ics no trae la junta');

// Nada cambió: no llama a GitHub.
const antes = llamadas.length;
await correr();
if (llamadas.length !== antes) falla('volvió a subir sin cambios');

// Cambia algo: actualiza el mismo gist.
await base.collection('actividades').doc('a2').set({
  nombre: 'Obra', fecha: hoy, hora: '12:00', actualizado: 3,
});
await correr();
f = await feedDoc();
if (gists.size !== 1 || !gists.get('g1').includes('SUMMARY:Obra')) {
  falla('no actualizó el gist');
}
if (llamadas.at(-1) !== 'PATCH /gists/g1') falla(`llamada: ${llamadas.at(-1)}`);
servidor.close();
console.log('OK: robot del calendario');
process.exit(0);
