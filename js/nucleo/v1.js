// Lectura de la v1 (solo lectura, la v1 no se entera): su documento
// users/{uid}. En el emulador las reglas solo tienen v2, así que las
// pruebas lo ponen en v2/{uid}/pruebas/v1.
import {
  doc, getDoc,
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import { auth, db, EMULADOR } from './firebase.js?v=10';

// Regresa los datos o null (no hay, o no se pudo leer).
export async function leerV1() {
  const uid = auth.currentUser?.uid;
  if (!uid) return null;
  const ref = EMULADOR ? doc(db, 'v2', uid, 'pruebas', 'v1')
    : doc(db, 'users', uid);
  const snap = await getDoc(ref);
  return snap.exists() ? snap.data() : null;
}

// Un documento de la v2 (o null).
export async function leerDoc(col, id) {
  const uid = auth.currentUser?.uid;
  if (!uid) return null;
  const snap = await getDoc(doc(db, 'v2', uid, col, id));
  return snap.exists() ? snap.data() : null;
}
