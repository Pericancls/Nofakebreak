// Arranque de la app.
import { $ } from './util/dom.js?v=20';
import { VERSION } from './version.js?v=20';
import { entrar, salir, alCambiarUsuario } from './nucleo/sesion.js?v=20';
import { alProblema } from './nucleo/datos.js?v=20';
import { registrarServiceWorker } from './nucleo/sw-registro.js?v=20';
import { ponerNube } from './ui/nube.js?v=20';
import { toast, prepararToast } from './ui/toast.js?v=20';
import { prepararPlan, abrirPlan } from './plan/vista.js?v=20';
import { prepararSemillas, olvidarSemillas } from './semillas/cargar.js?v=20';
import { prepararCrono, reiniciarCrono } from './crono/vista.js?v=20';
import { prepararRegistro, abrirRegistro } from './registro/vista.js?v=20';
import { prepararPantallas, ir } from './ui/pantallas.js?v=20';
import { prepararSemana, abrirSemana } from './medir/vista.js?v=20';
import { prepararAvisos, revisarAvisos } from './avisos/suscribir.js?v=20';
import { prepararImportar, olvidarImportar } from './historial/importar.js?v=20';
import { prepararCalendario, abrirCalendario } from './calendario/suscribir.js?v=20';
import { prepararObjetivos } from './objetivos/vista.js?v=20';

$('version').textContent = `v${VERSION}`;
registrarServiceWorker();
prepararToast();
prepararPlan();
prepararObjetivos();
prepararSemillas();
prepararCrono();
prepararRegistro();
prepararSemana();
prepararPantallas({ registro: abrirRegistro, semana: abrirSemana });
prepararAvisos();
prepararCalendario();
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
let cerrarCal = null;

alCambiarUsuario((usuario) => {
  cerrarPlan?.();
  cerrarPlan = null;
  cerrarCal?.();
  cerrarCal = null;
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
  cerrarCal = abrirCalendario();
  revisarAvisos().catch(() => {});
});
