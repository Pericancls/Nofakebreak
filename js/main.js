// Arranque de la app.
import { $, toast } from './dom.js?v=1';
import { VERSION } from './version.js?v=1';
import { entrar, salir, alCambiarUsuario } from './sesion.js?v=1';
import { alProblema } from './datos.js?v=1';
import { ponerNube } from './nube.js?v=1';
import {
  prepararActividades,
  mostrarActividades,
  limpiarActividades,
} from './actividades.js?v=1';
import { registrarServiceWorker } from './sw-registro.js?v=1';

$('version').textContent = `v${VERSION}`;
registrarServiceWorker();
prepararActividades();

$('btn-entrar').addEventListener('click', async () => {
  $('msg-entrar').innerHTML = await entrar();
});
$('btn-salir').addEventListener('click', salir);

alProblema((texto) => {
  ponerNube('error');
  toast(texto, 6000);
});

let dejarDeEscuchar = null;

alCambiarUsuario((usuario) => {
  dejarDeEscuchar?.();
  dejarDeEscuchar = null;
  limpiarActividades();
  $('entrada').hidden = !!usuario;
  $('app').hidden = !usuario;
  if (!usuario) {
    ponerNube('fuera');
    return;
  }
  $('correo').textContent = usuario.email || '';
  ponerNube('pendiente');
  dejarDeEscuchar = mostrarActividades();
});
