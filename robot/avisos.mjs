// Robot de avisos: corre en GitHub Actions cada ~5 min
// (.github/workflows/avisos.yml). Lee lo de HOY de cada usuario,
// decide qué avisos tocan (js/avisos/cuales.js) y los manda por
// Web Push a sus dispositivos. Lo enviado se anota en
// v2/{uid}/avisos/{id} para no repetir.
// Secretos del repo (los pone David): FIREBASE_SA (JSON de la cuenta
// de servicio de Firebase) y VAPID_PRIVATE.
// Lee poco a propósito (solo hoy): corre ~288 veces al día.
import admin from 'firebase-admin';
import webpush from 'web-push';
import { cuales } from '../js/avisos/cuales.js';
import { LLAVE_PUBLICA } from '../js/avisos/llave.js';
import { aTexto } from '../js/util/fechas.js';

const { FIREBASE_SA, VAPID_PRIVATE, FIRESTORE_EMULATOR_HOST } = process.env;
if ((!FIREBASE_SA && !FIRESTORE_EMULATOR_HOST) || !VAPID_PRIVATE) {
  console.log('Faltan los secretos FIREBASE_SA / VAPID_PRIVATE: no hago nada.');
  process.exit(0);
}

// Con FIRESTORE_EMULATOR_HOST (pruebas) usa el emulador.
admin.initializeApp(FIRESTORE_EMULATOR_HOST ? { projectId: 'demo-nofakebreak' }
  : { credential: admin.credential.cert(JSON.parse(FIREBASE_SA)) });
const db = admin.firestore();
webpush.setVapidDetails('https://pericancls.github.io/Nofakebreak/',
  LLAVE_PUBLICA, VAPID_PRIVATE);

const docs = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));

async function deUsuario(uid) {
  const base = db.collection('v2').doc(uid);
  const subs = docs(await base.collection('suscripciones').get())
    .filter((s) => !s.borrado);
  if (!subs.length) return;
  const ahora = new Date();
  const hoy = aTexto(ahora);
  const inicioHoy = new Date(ahora);
  inicioHoy.setHours(0, 0, 0, 0);
  const [delDia, instancias, recurrentes, bloquesHoy, abiertos, avisos] =
    await Promise.all([
      base.collection('actividades').where('fecha', '==', hoy).get(),
      base.collection('actividades').where('instancia', '==', hoy).get(),
      base.collection('recurrentes').get(),
      base.collection('bloques').where('inicio', '>=', inicioHoy.getTime()).get(),
      base.collection('bloques').where('fin', '==', null).get(),
      base.collection('avisos').where('fecha', '==', hoy).get(),
    ]);
  const actividades = new Map([...docs(delDia), ...docs(instancias)]
    .map((a) => [a.id, a]));
  const bloques = new Map([...docs(bloquesHoy), ...docs(abiertos)]
    .map((b) => [b.id, b]));
  const datos = {
    actividades: [...actividades.values()],
    plantillas: new Map(docs(recurrentes).map((t) => [t.id, t])),
    bloques: [...bloques.values()],
  };
  const enviados = new Set(docs(avisos).map((a) => a.id));
  for (const aviso of cuales(datos, enviados, ahora)) {
    await base.collection('avisos').doc(aviso.id).set({
      fecha: aviso.fecha, titulo: aviso.titulo, enviado: Date.now(),
      actualizado: Date.now(),
    });
    await Promise.all(subs.map((s) => mandar(base, s, aviso)));
    console.log(`${uid.slice(0, 6)}…: ${aviso.titulo}`);
  }
}

async function mandar(base, s, aviso) {
  const sub = { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } };
  const cuerpo = JSON.stringify({
    id: aviso.id, titulo: aviso.titulo, cuerpo: aviso.cuerpo,
  });
  try {
    await webpush.sendNotification(sub, cuerpo, { TTL: 15 * 60, urgency: 'high' });
  } catch (e) {
    // 404/410: ese dispositivo ya no existe (se quitó la app).
    if (e.statusCode === 404 || e.statusCode === 410) {
      await base.collection('suscripciones').doc(s.id)
        .set({ borrado: true, actualizado: Date.now() }, { merge: true });
    } else {
      console.log(`Error al mandar (${e.statusCode ?? e.message})`);
    }
  }
}

const usuarios = await db.collection('v2').listDocuments();
for (const u of usuarios) {
  try {
    await deUsuario(u.id);
  } catch (e) {
    console.log(`Error con ${u.id.slice(0, 6)}…: ${e.message}`);
  }
}
