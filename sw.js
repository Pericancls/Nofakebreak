// Service worker: la app abre sin internet y se actualiza sola.
// `npm run version` cambia VERSION y los ?v=N de abajo.
// Si agregas un archivo .js o .css, agrégalo aquí (la prueba
// tests/archivos.spec.js avisa si falta).
const VERSION = 24;
const CACHE = `nofakebreak-v${VERSION}`;
const SDK = 'https://www.gstatic.com/firebasejs/13.4.0/';

const ARCHIVOS = [
  './',
  'manifest.webmanifest?v=24',
  'iconos/icono.svg?v=24',
  'iconos/icono-180.png?v=24',
  'css/base.css?v=24',
  'css/plan.css?v=24',
  'css/editor.css?v=24',
  'css/horario.css?v=24',
  'css/registro.css?v=24',
  'css/historial.css?v=24',
  'css/medir.css?v=24',
  'css/objetivos.css?v=24',
  'js/main.js?v=24',
  'js/version.js?v=24',
  'js/nucleo/firebase.js?v=24',
  'js/nucleo/sesion.js?v=24',
  'js/nucleo/datos.js?v=24',
  'js/nucleo/sw-registro.js?v=24',
  'js/util/dom.js?v=24',
  'js/util/fechas.js?v=24',
  'js/ui/nube.js?v=24',
  'js/ui/toast.js?v=24',
  'js/plan/acciones.js?v=24',
  'js/plan/acomodar.js?v=24',
  'js/plan/deslizar.js?v=24',
  'js/plan/dias.js?v=24',
  'js/plan/duracion.js?v=24',
  'js/plan/editor.js?v=24',
  'js/plan/estado.js?v=24',
  'js/plan/fila.js?v=24',
  'js/plan/levantar.js?v=24',
  'js/plan/listas.js?v=24',
  'js/plan/categorias.js?v=24',
  'js/plan/lugar.js?v=24',
  'js/plan/orden.js?v=24',
  'js/plan/reglas.js?v=24',
  'js/plan/soltar.js?v=24',
  'js/plan/vista.js?v=24',
  'js/horario/proyeccion.js?v=24',
  'js/horario/vista.js?v=24',
  'js/horario/alto.js?v=24',
  'js/semillas/cargar.js?v=24',
  'js/crono/tiempo.js?v=24',
  'js/crono/acciones.js?v=24',
  'js/semillas/dic-4.js?v=24',
  'js/semillas/dic-10.js?v=24',
  'js/semillas/faltan.js?v=24',
  'js/objetivos/semana.js?v=24',
  'js/objetivos/vista.js?v=24',
  'js/ui/pantallas.js?v=24',
  'js/ui/arrastrar.js?v=24',
  'js/registro/dia.js?v=24',
  'js/registro/vista.js?v=24',
  'js/registro/editor.js?v=24',
  'js/calendario/ics.js?v=24',
  'js/calendario/abrir.js?v=24',
  'js/calendario/feed.js?v=24',
  'js/calendario/suscribir.js?v=24',
  'js/avisos/cuales.js?v=24',
  'js/avisos/llave.js?v=24',
  'js/avisos/suscribir.js?v=24',
  'js/nucleo/v1.js?v=24',
  'js/historial/v1.js?v=24',
  'js/historial/importar.js?v=24',
  'js/medir/calculo.js?v=24',
  'js/medir/graficas.js?v=24',
  'js/medir/vista.js?v=24',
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
    icon: 'iconos/icono-180.png?v=24',
  }));
});

self.addEventListener('notificationclick', (ev) => {
  ev.notification.close();
  ev.waitUntil(self.clients.matchAll({ type: 'window' }).then((ws) => {
    const w = ws[0];
    return w ? w.focus() : self.clients.openWindow('./');
  }));
});
