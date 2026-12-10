// Abre el .ics: en iPhone/iPad directo como data URL (sale la tarjeta
// del Calendario); en la compu se descarga el archivo.
import { ics } from './ics.js?v=16';

const esIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// Regresa false si no tiene hora.
export function agregarAlCalendario(item) {
  const texto = ics(item);
  if (!texto) return false;
  if (esIOS()) {
    location.href = `data:text/calendar;charset=utf-8,${encodeURIComponent(texto)}`;
    return true;
  }
  const url = URL.createObjectURL(new Blob([texto], { type: 'text/calendar' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(item.nombre || 'actividad').replace(/[\\/:*?"<>|]/g, '')}.ics`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}
