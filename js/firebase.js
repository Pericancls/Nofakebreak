// Conexión a Firebase (mismo proyecto que la v1; la v2 usa v2/{uid}).
import { initializeApp } from
  'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { getAuth, connectAuthEmulator } from
  'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  connectFirestoreEmulator,
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

// Config pública: la seguridad la dan firestore.rules, no esto.
const fbConfig = {
  apiKey: 'AIzaSyBjd6EOuM9VtEodZ7GtEeGY1KG66Umwzgo',
  authDomain: 'temporizador-de-actividades.firebaseapp.com',
  projectId: 'temporizador-de-actividades',
  storageBucket: 'temporizador-de-actividades.firebasestorage.app',
  messagingSenderId: '150673495434',
  appId: '1:150673495434:web:468eb73e3bfde86f77a473',
};

// Pruebas: en localhost con ?emu usa los emuladores locales.
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
export const EMULADOR =
  local && new URLSearchParams(location.search).has('emu');

const config = EMULADOR
  ? { ...fbConfig, projectId: 'demo-nofakebreak' }
  : fbConfig;

export const app = initializeApp(config);
export const auth = getAuth(app);

// Caché sin internet: todo se guarda local y se junta al reconectar.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager(),
  }),
});

if (EMULADOR) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', {
    disableWarnings: true,
  });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
