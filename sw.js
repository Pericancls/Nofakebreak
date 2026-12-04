// Service worker: la app abre sin internet y se actualiza sola.
// `npm run version` cambia VERSION y los ?v=N de abajo.
// Si agregas un archivo .js o .css, agrégalo aquí (la prueba
// tests/archivos.spec.js avisa si falta).
const VERSION = 6;
const CACHE = `nofakebreak-v${VERSION}`;
const SDK = 'https://www.gstatic.com/firebasejs/13.4.0/';

const ARCHIVOS = [
  './',
  'manifest.webmanifest?v=6',
  'iconos/icono.svg?v=6',
  'iconos/icono-180.png?v=6',
  'css/base.css?v=6',
  'css/plan.css?v=6',
  'css/editor.css?v=6',
  'css/horario.css?v=6',
  'css/crono.css?v=6',
  'css/registro.css?v=6',
  'css/historial.css?v=6',
  'css/medir.css?v=6',
  'js/main.js?v=6',
  'js/version.js?v=6',
  'js/nucleo/firebase.js?v=6',
  'js/nucleo/sesion.js?v=6',
  'js/nucleo/datos.js?v=6',
  'js/nucleo/sw-registro.js?v=6',
  'js/util/dom.js?v=6',
  'js/util/fechas.js?v=6',
  'js/ui/nube.js?v=6',
  'js/ui/toast.js?v=6',
  'js/plan/acciones.js?v=6',
  'js/plan/deslizar.js?v=6',
  'js/plan/dias.js?v=6',
  'js/plan/editor.js?v=6',
  'js/plan/estado.js?v=6',
  'js/plan/fila.js?v=6',
  'js/plan/listas.js?v=6',
  'js/plan/reglas.js?v=6',
  'js/plan/vista.js?v=6',
  'js/horario/proyeccion.js?v=6',
  'js/horario/vista.js?v=6',
  'js/semillas/cargar.js?v=6',
  'js/crono/tiempo.js?v=6',
  'js/crono/acciones.js?v=6',
  'js/crono/aviso.js?v=6',
  'js/crono/rapidos.js?v=6',
  'js/crono/vista.js?v=6',
  'js/semillas/dic-4.js?v=6',
  'js/ui/pantallas.js?v=6',
  'js/registro/dia.js?v=6',
  'js/registro/vista.js?v=6',
  'js/registro/editor.js?v=6',
  'js/calendario/ics.js?v=6',
  'js/calendario/abrir.js?v=6',
  'js/avisos/cuales.js?v=6',
  'js/avisos/llave.js?v=6',
  'js/avisos/suscribir.js?v=6',
  'js/nucleo/v1.js?v=6',
  'js/historial/v1.js?v=6',
  'js/historial/importar.js?v=6',
  'js/medir/calculo.js?v=6',
  'js/medir/graficas.js?v=6',
  'js/medir/vista.js?v=6',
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

// Avisos (robot/avisos.mjs manda { titulo, cuerpo, id }).
self.addEventListener('push', (ev) => {
  let d = {};
  try {
    d = ev.data ? ev.data.json() : {};
  } catch {
    d = { titulo: ev.data?.text() };
  }
  ev.waitUntil(self.registration.showNotification(d.titulo || 'Nofakebreak', {
    body: d.cuerpo || '', tag: d.id || 'nofakebreak',
    icon: 'iconos/icono-180.png?v=6',
  }));
});

self.addEventListener('notificationclick', (ev) => {
  ev.notification.close();
  ev.waitUntil(self.clients.matchAll({ type: 'window' }).then((ws) => {
    const w = ws[0];
    return w ? w.focus() : self.clients.openWindow('./');
  }));
});
