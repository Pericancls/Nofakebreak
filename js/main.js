// Arranque de la app.
import { $ } from './util/dom.js?v=12';
import { VERSION } from './version.js?v=12';
import { entrar, salir, alCambiarUsuario } from './nucleo/sesion.js?v=12';
import { alProblema } from './nucleo/datos.js?v=12';
import { registrarServiceWorker } from './nucleo/sw-registro.js?v=12';
import { ponerNube } from './ui/nube.js?v=12';
import { toast, prepararToast } from './ui/toast.js?v=12';
import { prepararPlan, abrirPlan } from './plan/vista.js?v=12';
import { prepararSemillas, olvidarSemillas } from './semillas/cargar.js?v=12';
import { prepararCrono, reiniciarCrono } from './crono/vista.js?v=12';
import { prepararRegistro, abrirRegistro } from './registro/vista.js?v=12';
import { prepararPantallas, ir } from './ui/pantallas.js?v=12';
import { prepararSemana, abrirSemana } from './medir/vista.js?v=12';
import { prepararAvisos, revisarAvisos } from './avisos/suscribir.js?v=12';
import { prepararImportar, olvidarImportar } from './historial/importar.js?v=12';

$('version').textContent = `v${VERSION}`;
registrarServiceWorker();
prepararToast();
prepararPlan();
prepararSemillas();
prepararCrono();
prepararRegistro();
prepararSemana();
prepararPantallas({ registro: abrirRegistro, semana: abrirSemana });
prepararAvisos();
prepararImportar();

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
  olvidarImportar();
  reiniciarCrono();
  $('entrada').hidden = !!usuario;
  $('app').hidden = !usuario;
  $('cuenta').hidden = !usuario;
  $('pantallas').hidden = !usuario;
  ir('planear');
  if (!usuario) {
    ponerNube('fuera');
    return;
  }
  $('correo').textContent = usuario.email || '';
  ponerNube('pendiente');
  cerrarPlan = abrirPlan();
  revisarAvisos().catch(() => {});
});
