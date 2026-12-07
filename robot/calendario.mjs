// Robot del calendario: corre junto con el de avisos
// (.github/workflows/avisos.yml). Para cada usuario que lo pidió
// (v2/{uid}/calendario/feed con pedido: true) arma el .ics
// (js/calendario/feed.js) y lo sube a un gist SECRETO de GitHub; el
// iPhone está suscrito a ese enlace y lo vuelve a leer solo.
// Secretos del repo (los pone David): FIREBASE_SA y GIST_TOKEN (token
// de GitHub con permiso solo de "gist").
// Lee poco: 3 lecturas por vuelta; todo solo si algo cambió o es otro día.
import admin from 'firebase-admin';
import { createHash } from 'node:crypto';
import { feed, ventana } from '../js/calendario/feed.js';
import { aTexto } from '../js/util/fechas.js';

const {
  FIREBASE_SA, GIST_TOKEN, FIRESTORE_EMULATOR_HOST,
  GITHUB_API = 'https://api.github.com', SOLO_UID,
} = process.env;
if ((!FIREBASE_SA && !FIRESTORE_EMULATOR_HOST) || !GIST_TOKEN) {
  console.log('Faltan los secretos FIREBASE_SA / GIST_TOKEN: no hago nada.');
  process.exit(0);
}

admin.initializeApp(FIRESTORE_EMULATOR_HOST ? { projectId: 'demo-nofakebreak' }
  : { credential: admin.credential.cert(JSON.parse(FIREBASE_SA)) });
const db = admin.firestore();
const ARCHIVO = 'nofakebreak.ics';

const docs = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));

// Último cambio de una colección (1 lectura).
async function ultimo(col) {
  const s = await col.orderBy('actualizado', 'desc').limit(1).get();
  return s.empty ? 0 : s.docs[0].get('actualizado') ?? 0;
}

async function github(metodo, ruta, cuerpo) {
  const r = await fetch(`${GITHUB_API}${ruta}`, {
    method: metodo,
    headers: {
      Authorization: `Bearer ${GIST_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'nofakebreak-robot',
    },
    body: JSON.stringify(cuerpo),
  });
  if (!r.ok) {
    const e = new Error(`GitHub ${r.status}`);
    e.status = r.status;
    throw e;
  }
  return r.json();
}

// Sube el .ics: actualiza el gist o, si no hay (o lo borraron), crea
// uno secreto. Regresa { gist, url } (url = siempre la última versión).
async function subir(gist, texto) {
  const files = { [ARCHIVO]: { content: texto } };
  let g = null;
  if (gist) {
    try {
      g = await github('PATCH', `/gists/${gist}`, { files });
    } catch (e) {
      if (e.status !== 404) throw e;
    }
  }
  g ??= await github('POST', '/gists', {
    public: false, description: 'Nofakebreak (calendario)', files,
  });
  const url = g.files[ARCHIVO].raw_url.replace(/\/raw\/[0-9a-f]+\//, '/raw/');
  return { gist: g.id, url };
}

async function deUsuario(uid) {
  const base = db.collection('v2').doc(uid);
  const ref = base.collection('calendario').doc('feed');
  const yo = (await ref.get()).data();
  if (!yo?.pedido || yo.borrado) return;
  const hoy = aTexto(new Date());
  const [ua, ur] = await Promise.all([
    ultimo(base.collection('actividades')),
    ultimo(base.collection('recurrentes')),
  ]);
  const firma = `${hoy}|${ua}|${ur}`;
  if (yo.url && yo.firma === firma) return;

  const [inicio] = ventana(hoy);
  const [porFecha, instancias, recurrentes] = await Promise.all([
    base.collection('actividades').where('fecha', '>=', inicio).get(),
    base.collection('actividades').where('instancia', '>=', inicio).get(),
    base.collection('recurrentes').get(),
  ]);
  const actividades = new Map([...docs(porFecha), ...docs(instancias)]
    .map((a) => [a.id, a]));
  const texto = feed({
    actividades: [...actividades.values()],
    plantillas: new Map(docs(recurrentes).map((t) => [t.id, t])),
  }, hoy, Math.max(ua, ur));
  const hash = createHash('sha256').update(texto).digest('hex').slice(0, 16);
  let { gist, url } = yo;
  if (!url || yo.hash !== hash) ({ gist, url } = await subir(gist, texto));
  await ref.set({ gist, url, firma, hash, generado: Date.now(),
    actualizado: Date.now() }, { merge: true });
  console.log(`${uid.slice(0, 6)}…: calendario al día`);
}

// SOLO_UID: para la prueba (no tocar a los demás usuarios del emulador).
const usuarios = SOLO_UID ? [{ id: SOLO_UID }]
  : await db.collection('v2').listDocuments();
for (const u of usuarios) {
  try {
    await deUsuario(u.id);
  } catch (e) {
    console.log(`Error con ${u.id.slice(0, 6)}…: ${e.message}`);
  }
}
