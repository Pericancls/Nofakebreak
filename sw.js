// Service worker: la app abre sin internet y se actualiza sola.
// `npm run version` cambia VERSION y los ?v=N de abajo.
// Si agregas un archivo .js o .css, agrégalo aquí (la prueba
// tests/archivos.spec.js avisa si falta).
const VERSION = 14;
const CACHE = `nofakebreak-v${VERSION}`;
const SDK = 'https://www.gstatic.com/firebasejs/13.4.0/';

const ARCHIVOS = [
  './',
  'manifest.webmanifest?v=14',
  'iconos/icono.svg?v=14',
  'iconos/icono-180.png?v=14',
  'css/base.css?v=14',
  'css/plan.css?v=14',
  'css/editor.css?v=14',
  'css/horario.css?v=14',
  'css/crono.css?v=14',
  'css/registro.css?v=14',
  'css/historial.css?v=14',
  'css/medir.css?v=14',
  'js/main.js?v=14',
  'js/version.js?v=14',
  'js/nucleo/firebase.js?v=14',
  'js/nucleo/sesion.js?v=14',
  'js/nucleo/datos.js?v=14',
  'js/nucleo/sw-registro.js?v=14',
  'js/util/dom.js?v=14',
  'js/util/fechas.js?v=14',
  'js/ui/nube.js?v=14',
  'js/ui/toast.js?v=14',
  'js/plan/acciones.js?v=14',
  'js/plan/deslizar.js?v=14',
  'js/plan/dias.js?v=14',
  'js/plan/duracion.js?v=14',
  'js/plan/editor.js?v=14',
  'js/plan/estado.js?v=14',
  'js/plan/fila.js?v=14',
  'js/plan/levantar.js?v=14',
  'js/plan/listas.js?v=14',
  'js/plan/lugar.js?v=14',
  'js/plan/orden.js?v=14',
  'js/plan/reglas.js?v=14',
  'js/plan/soltar.js?v=14',
  'js/plan/vista.js?v=14',
  'js/horario/proyeccion.js?v=14',
  'js/horario/vista.js?v=14',
  'js/semillas/cargar.js?v=14',
  'js/crono/tiempo.js?v=14',
  'js/crono/acciones.js?v=14',
  'js/crono/aviso.js?v=14',
  'js/crono/rapidos.js?v=14',
  'js/crono/vista.js?v=14',
  'js/semillas/dic-4.js?v=14',
  'js/ui/pantallas.js?v=14',
  'js/ui/arrastrar.js?v=14',
  'js/registro/dia.js?v=14',
  'js/registro/vista.js?v=14',
  'js/registro/editor.js?v=14',
  'js/calendario/ics.js?v=14',
  'js/calendario/abrir.js?v=14',
  'js/calendario/feed.js?v=14',
  'js/calendario/suscribir.js?v=14',
  'js/avisos/cuales.js?v=14',
  'js/avisos/llave.js?v=14',
  'js/avisos/suscribir.js?v=14',
  'js/nucleo/v1.js?v=14',
  'js/historial/v1.js?v=14',
  'js/historial/importar.js?v=14',
  'js/medir/calculo.js?v=14',
  'js/medir/graficas.js?v=14',
  'js/medir/vista.js?v=14',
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
    icon: 'iconos/icono-180.png?v=14',
  }));
});

self.addEventListener('notificationclick', (ev) => {
  ev.notification.close();
  ev.waitUntil(self.clients.matchAll({ type: 'window' }).then((ws) => {
    const w = ws[0];
    return w ? w.focus() : self.clients.openWindow('./');
  }));
});
