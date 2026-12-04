// Arranque de la app.
import { $ } from './util/dom.js?v=2';
import { VERSION } from './version.js?v=2';
import { entrar, salir, alCambiarUsuario } from './nucleo/sesion.js?v=2';
import { alProblema } from './nucleo/datos.js?v=2';
import { registrarServiceWorker } from './nucleo/sw-registro.js?v=2';
import { ponerNube } from './ui/nube.js?v=2';
import { toast, prepararToast } from './ui/toast.js?v=2';
import { prepararPlan, abrirPlan } from './plan/vista.js?v=2';

$('version').textContent = `v${VERSION}`;
registrarServiceWorker();
prepararToast();
prepararPlan();

$('btn-entrar').addEventListener('click', async () => {
  $('msg-entrar').innerHTML = await entrar();
});
$('btn-salir').addEventListener('click', salir);

alProblema((texto) => {
  ponerNube('error');
  toast(texto, { ms: 6000 });
});

let cerrarPlan = null;

alCambiarUsuario((usuario) => {
  cerrarPlan?.();
  cerrarPlan = null;
  $('entrada').hidden = !!usuario;
  $('app').hidden = !usuario;
  $('cuenta').hidden = !usuario;
  if (!usuario) {
    ponerNube('fuera');
    return;
  }
  $('correo').textContent = usuario.email || '';
  ponerNube('pendiente');
  cerrarPlan = abrirPlan();
});
