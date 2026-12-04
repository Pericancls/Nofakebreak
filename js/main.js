// Arranque de la app.
import { $ } from './util/dom.js?v=3';
import { VERSION } from './version.js?v=3';
import { entrar, salir, alCambiarUsuario } from './nucleo/sesion.js?v=3';
import { alProblema } from './nucleo/datos.js?v=3';
import { registrarServiceWorker } from './nucleo/sw-registro.js?v=3';
import { ponerNube } from './ui/nube.js?v=3';
import { toast, prepararToast } from './ui/toast.js?v=3';
import { prepararPlan, abrirPlan } from './plan/vista.js?v=3';
import { prepararSemillas, olvidarSemillas } from './semillas/cargar.js?v=3';

$('version').textContent = `v${VERSION}`;
registrarServiceWorker();
prepararToast();
prepararPlan();
prepararSemillas();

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
  olvidarSemillas();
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
