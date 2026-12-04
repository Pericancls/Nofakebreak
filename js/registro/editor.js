// Editor de un bloque del registro: hora de inicio y fin. Borrar es
// suave y se puede deshacer.
import { $ } from '../util/dom.js?v=11';
import { titulo, aTexto } from '../util/fechas.js?v=11';
import { guardar } from '../nucleo/datos.js?v=11';
import { toast } from '../ui/toast.js?v=11';
import { horaDe, nuevasHoras } from './dia.js?v=11';

let actual = null;

export function prepararEditorBloque() {
  $('be-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (!actual) return;
    const r = nuevasHoras(actual, {
      inicio: $('be-inicio').value, fin: $('be-fin').value,
    }, Date.now());
    if (r.error) {
      $('be-error').textContent = r.error;
      return;
    }
    if (Object.keys(r.campos).length) guardar('bloques', actual.id, r.campos);
    $('bloque-editor').close();
  });
  $('be-cancelar').addEventListener('click', () => $('bloque-editor').close());
  $('be-borrar').addEventListener('click', () => {
    const b = actual;
    if (!b) return;
    const fin = b.fin ? {} : { fin: Date.now() };
    guardar('bloques', b.id, { ...fin, borrado: true });
    $('bloque-editor').close();
    toast(`Bloque borrado: ${b.nombre}`, {
      accion: 'Deshacer',
      alAccion: () => guardar('bloques', b.id, { borrado: false }),
    });
  });
  $('bloque-editor').addEventListener('close', () => { actual = null; });
}

export function abrirEditorBloque(bloque) {
  actual = bloque;
  $('be-titulo').textContent = bloque.nombre;
  $('be-fecha').textContent = titulo(aTexto(new Date(bloque.inicio)));
  $('be-inicio').value = horaDe(bloque.inicio);
  $('be-fin').value = bloque.fin ? horaDe(bloque.fin) : '';
  $('be-fin').disabled = !bloque.fin;
  $('be-nota').textContent = bloque.fin ? ''
    : 'Sigue corriendo: el fin lo pone la pausa.';
  $('be-error').textContent = '';
  $('bloque-editor').showModal();
}
