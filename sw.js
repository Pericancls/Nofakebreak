// Service worker: la app abre sin internet y se actualiza sola.
// `npm run version` cambia VERSION y los ?v=N de abajo.
// Si agregas un archivo .js o .css, agrégalo aquí (la prueba
// tests/archivos.spec.js avisa si falta).
const VERSION = 12;
const CACHE = `nofakebreak-v${VERSION}`;
const SDK = 'https://www.gstatic.com/firebasejs/13.4.0/';

const ARCHIVOS = [
  './',
  'manifest.webmanifest?v=12',
  'iconos/icono.svg?v=12',
  'iconos/icono-180.png?v=12',
  'css/base.css?v=12',
  'css/plan.css?v=12',
  'css/editor.css?v=12',
  'css/horario.css?v=12',
  'css/crono.css?v=12',
  'css/registro.css?v=12',
  'css/historial.css?v=12',
  'css/medir.css?v=12',
  'js/main.js?v=12',
  'js/version.js?v=12',
  'js/nucleo/firebase.js?v=12',
  'js/nucleo/sesion.js?v=12',
  'js/nucleo/datos.js?v=12',
  'js/nucleo/sw-registro.js?v=12',
  'js/util/dom.js?v=12',
  'js/util/fechas.js?v=12',
  'js/ui/nube.js?v=12',
  'js/ui/toast.js?v=12',
  'js/plan/acciones.js?v=12',
  'js/plan/deslizar.js?v=12',
  'js/plan/dias.js?v=12',
  'js/plan/duracion.js?v=12',
  'js/plan/editor.js?v=12',
  'js/plan/estado.js?v=12',
  'js/plan/fila.js?v=12',
  'js/plan/levantar.js?v=12',
  'js/plan/listas.js?v=12',
  'js/plan/lugar.js?v=12',
  'js/plan/orden.js?v=12',
  'js/plan/reglas.js?v=12',
  'js/plan/soltar.js?v=12',
  'js/plan/vista.js?v=12',
  'js/horario/proyeccion.js?v=12',
  'js/horario/vista.js?v=12',
  'js/semillas/cargar.js?v=12',
  'js/crono/tiempo.js?v=12',
  'js/crono/acciones.js?v=12',
  'js/crono/aviso.js?v=12',
  'js/crono/rapidos.js?v=12',
  'js/crono/vista.js?v=12',
  'js/semillas/dic-4.js?v=12',
  'js/ui/pantallas.js?v=12',
  'js/ui/arrastrar.js?v=12',
  'js/registro/dia.js?v=12',
  'js/registro/vista.js?v=12',
  'js/registro/editor.js?v=12',
  'js/calendario/ics.js?v=12',
  'js/calendario/abrir.js?v=12',
  'js/avisos/cuales.js?v=12',
  'js/avisos/llave.js?v=12',
  'js/avisos/suscribir.js?v=12',
  'js/nucleo/v1.js?v=12',
  'js/historial/v1.js?v=12',
  'js/historial/importar.js?v=12',
  'js/medir/calculo.js?v=12',
  'js/medir/graficas.js?v=12',
  'js/medir/vista.js?v=12',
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
    icon: 'iconos/icono-180.png?v=12',
  }));
});

self.addEventListener('notificationclick', (ev) => {
  ev.notification.close();
  ev.waitUntil(self.clients.matchAll({ type: 'window' }).then((ws) => {
    const w = ws[0];
    return w ? w.focus() : self.clients.openWindow('./');
  }));
});
