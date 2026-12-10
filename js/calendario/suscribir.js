// 📅 Calendario del iPhone (botón del pie): la primera vez lo pide
// (v2/{uid}/calendario/feed { pedido: true }); el robot
// (robot/calendario.mjs) arma el .ics y deja el enlace en `url`.
// Con enlace: en iPhone/iPad abre "Suscribirse"; en la compu lo copia.
import { $ } from '../util/dom.js?v=17';
import { guardar, escuchar } from '../nucleo/datos.js?v=17';
import { toast } from '../ui/toast.js?v=17';

const esIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

let feed = null;

function pintar() {
  const b = $('btn-cal');
  b.textContent = feed?.url ? '📅 Calendario'
    : feed?.pedido ? '📅 Preparando calendario…' : '📅 Ver en el calendario';
}

async function copiar(url) {
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    return false;
  }
}

async function alClic() {
  if (!feed?.pedido) {
    guardar('calendario', 'feed', { pedido: true, borrado: false });
    toast('📅 Listo: en unos minutos queda tu calendario. '
      + 'Luego toca 📅 otra vez para suscribirte.', { ms: 7000 });
    return;
  }
  if (!feed.url) {
    toast('Todavía se está preparando. Vuelve a intentar en unos minutos.',
      { ms: 6000 });
    return;
  }
  const copiado = await copiar(feed.url);
  if (esIOS()) {
    location.href = feed.url.replace(/^https?:/, 'webcal:');
    return;
  }
  toast(copiado
    ? 'Enlace copiado. En Outlook: Agregar calendario → Desde Internet → pegar.'
    : `Suscríbete a: ${feed.url}`, { ms: 9000 });
}

export function prepararCalendario() {
  $('btn-cal').addEventListener('click', alClic);
}

// Al entrar: escucha el estado. Regresa la función para dejar de oír.
export function abrirCalendario() {
  feed = null;
  pintar();
  return escuchar('calendario', (lista) => {
    feed = lista.find((d) => d.id === 'feed' && !d.borrado) ?? null;
    pintar();
  });
}
