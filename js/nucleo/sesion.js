// Login con Google.
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { auth } from './firebase.js?v=15';

const BLOQUEADA = `
  <b>Safari bloqueó la ventana de Google.</b>
  <ol>
    <li>Abre <b>Ajustes</b> del iPhone/iPad.</li>
    <li>Entra a <b>Apps → Safari</b>.</li>
    <li>Apaga <b>Bloquear ventanas</b> (ventanas emergentes).</li>
    <li>Regresa aquí y toca <b>Entrar con Google</b> otra vez.</li>
  </ol>
  En la compu: permite ventanas emergentes para este sitio.`;

const MENSAJES = {
  'auth/popup-blocked': BLOQUEADA,
  'auth/network-request-failed':
    'Sin internet. Para entrar la primera vez necesitas conexión.',
  'auth/unauthorized-domain':
    'Este sitio no está autorizado en Firebase (Authentication).',
};

const IGNORAR = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];

// Regresa '' si entró (o si cerró la ventana), o un mensaje en HTML.
export async function entrar() {
  try {
    await signInWithPopup(auth, new GoogleAuthProvider());
    return '';
  } catch (e) {
    if (IGNORAR.includes(e.code)) return '';
    return MENSAJES[e.code] || `No se pudo entrar (${e.code || e.message}).`;
  }
}

export const salir = () => signOut(auth);

export const alCambiarUsuario = (fn) => onAuthStateChanged(auth, fn);
