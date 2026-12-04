// Registra el service worker. Cuando llega una versión nueva,
// recarga una vez para que el iPhone no se quede con archivos viejos.
export function registrarServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const habiaUno = !!navigator.serviceWorker.controller;
  let recargado = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!habiaUno || recargado) return;
    recargado = true;
    location.reload();
  });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
