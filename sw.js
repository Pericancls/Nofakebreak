// Service worker: la app abre sin internet y se actualiza sola.
// `npm run version` cambia VERSION y los ?v=N de abajo.
// Si agregas un archivo .js o .css, agrégalo aquí (la prueba
// tests/archivos.spec.js avisa si falta).
const VERSION = 3;
const CACHE = `nofakebreak-v${VERSION}`;
const SDK = 'https://www.gstatic.com/firebasejs/13.4.0/';

const ARCHIVOS = [
  './',
  'manifest.webmanifest?v=3',
  'iconos/icono.svg?v=3',
  'iconos/icono-180.png?v=3',
  'css/base.css?v=3',
  'css/plan.css?v=3',
  'css/editor.css?v=3',
  'css/horario.css?v=3',
  'js/main.js?v=3',
  'js/version.js?v=3',
  'js/nucleo/firebase.js?v=3',
  'js/nucleo/sesion.js?v=3',
  'js/nucleo/datos.js?v=3',
  'js/nucleo/sw-registro.js?v=3',
  'js/util/dom.js?v=3',
  'js/util/fechas.js?v=3',
  'js/ui/nube.js?v=3',
  'js/ui/toast.js?v=3',
  'js/plan/acciones.js?v=3',
  'js/plan/deslizar.js?v=3',
  'js/plan/dias.js?v=3',
  'js/plan/editor.js?v=3',
  'js/plan/estado.js?v=3',
  'js/plan/fila.js?v=3',
  'js/plan/listas.js?v=3',
  'js/plan/reglas.js?v=3',
  'js/plan/vista.js?v=3',
  'js/horario/proyeccion.js?v=3',
  'js/horario/vista.js?v=3',
  'js/semillas/cargar.js?v=3',
  'js/semillas/dic-4.js?v=3',
  `${SDK}firebase-app.js`,
  `${SDK}firebase-auth.js`,
  `${SDK}firebase-firestore.js`,
];
self.addEventListener('install', (ev) => {
  const pedidos = ARCHIVOS.map((u) => new Request(u, { cache: 'reload' }));
  ev.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(pedidos))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(
    caches.keys()
      .then((ks) => ks.filter((k) => k !== CACHE))
      .then((viejos) => Promise.all(viejos.map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    ev.respondWith(primeroRed(req));
    return;
  }
  const propio = new URL(req.url).origin === location.origin;
  if (propio || req.url.startsWith(SDK)) ev.respondWith(primeroCache(req));
  // Lo demás (Firestore, login) pasa directo.
});

// La página: de internet si se puede (máx. 4 s); si no, la guardada.
async function primeroRed(req) {
  try {
    const res = await conLimite(fetch(req.url, { cache: 'no-cache' }), 4000);
    if (res.ok) return res;
  } catch {
    // sin internet
  }
  return (await caches.match('./')) || Response.error();
}

async function primeroCache(req) {
  const guardado = await caches.match(req);
  if (guardado) return guardado;
  const res = await fetch(req);
  if (res.ok) {
    const copia = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copia));
  }
  return res;
}

function conLimite(promesa, ms) {
  const tope = new Promise((_, no) => setTimeout(no, ms));
  return Promise.race([promesa, tope]);
}
