// 🔔 Avisos: pide permiso y guarda la suscripción de este dispositivo
// en v2/{uid}/suscripciones/{id}. El robot (robot/avisos.mjs) manda
// los avisos. En iPhone solo funciona con la app en la pantalla de
// inicio (iOS 16.4+).
import { $ } from '../util/dom.js?v=13';
import { guardar } from '../nucleo/datos.js?v=13';
import { toast } from '../ui/toast.js?v=13';
import { LLAVE_PUBLICA } from './llave.js?v=13';

const soporta = () => 'serviceWorker' in navigator && 'PushManager' in window
  && 'Notification' in window;

function bytes(b64) {
  const s = atob(b64.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

async function idDe(endpoint) {
  const h = await crypto.subtle.digest('SHA-256',
    new TextEncoder().encode(endpoint));
  return [...new Uint8Array(h).slice(0, 12)]
    .map((x) => x.toString(16).padStart(2, '0')).join('');
}

async function guardarSuscripcion(sub) {
  const j = sub.toJSON();
  guardar('suscripciones', await idDe(j.endpoint), {
    endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth,
    dispositivo: navigator.userAgent.slice(0, 120), borrado: false,
  });
}

function pintar(activos) {
  $('btn-avisos').textContent = activos ? '🔔 Avisos activos' : '🔔 Activar avisos';
}

export function prepararAvisos() {
  $('btn-avisos').addEventListener('click', activar);
}

// Al entrar: si ya hay permiso, refresca la suscripción.
export async function revisarAvisos() {
  pintar(false);
  if (!soporta() || Notification.permission !== 'granted') return;
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();
  if (!sub) return;
  await guardarSuscripcion(sub);
  pintar(true);
}

async function activar() {
  if (!soporta()) {
    toast('En iPhone: primero agrega la app a la pantalla de inicio '
      + '(Compartir → Agregar a inicio) y ábrela desde ahí.', { ms: 8000 });
    return;
  }
  try {
    const permiso = await Notification.requestPermission();
    if (permiso !== 'granted') {
      toast('Sin permiso para avisos. Actívalo en Ajustes → Notificaciones.',
        { ms: 6000 });
      return;
    }
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription()
      || await reg.pushManager.subscribe({
        userVisibleOnly: true, applicationServerKey: bytes(LLAVE_PUBLICA),
      });
    await guardarSuscripcion(sub);
    pintar(true);
    toast('🔔 Listo: te aviso 30 min antes y si llevas rato sin nada.');
  } catch (e) {
    toast(`No se pudieron activar los avisos (${e.message}).`, { ms: 6000 });
  }
}
