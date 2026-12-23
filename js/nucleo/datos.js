// Capa de datos: un documento por cosa en v2/{uid}/<colección>/{id}.
// - Cada cambio lleva `actualizado` (hora del cambio, en ms).
// - Cosas distintas se juntan; en la misma gana el cambio más reciente
//   (lo hacen cumplir las reglas de Firestore, ver firestore.rules).
// - Borrado suave: `borrado: true`; el documento nunca se elimina.
import {
  doc,
  setDoc,
  collection,
  onSnapshot,
  getDocFromServer,
  waitForPendingWrites,
  increment,
  deleteField,
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import { auth, db } from './firebase.js?v=32';

const avisos = new Set();

// fn(texto) se llama si un cambio no se pudo guardar.
export function alProblema(fn) {
  avisos.add(fn);
  return () => avisos.delete(fn);
}

function avisar(texto) {
  avisos.forEach((fn) => fn(texto));
}

let ultimo = 0;

// Hora del cambio; en este dispositivo nunca se repite ni retrocede.
function ahora() {
  ultimo = Math.max(Date.now(), ultimo + 1);
  return ultimo;
}

function uid() {
  const u = auth.currentUser;
  if (!u) throw new Error('Sin sesión');
  return u.uid;
}

export const nuevoId = () => crypto.randomUUID();

// Para contadores: guardar(col, id, { movidas: sumar(1) }).
// Se suma en el servidor, así dos dispositivos no se pisan la cuenta.
export const sumar = (n) => increment(n);

// Guarda solo los campos dados (los demás se quedan como están).
// No espera al servidor: sin internet queda en la caché y se sube luego.
// Dentro de un mapa (como `dia`), guardar MEZCLA con lo que ya tenía:
// para quitar una llave hay que mandarla con quitar().
export const quitar = () => deleteField();

export function guardar(col, id, campos) {
  const ref = doc(db, 'v2', uid(), col, id);
  const hora = ahora();
  setDoc(ref, { ...campos, actualizado: hora }, { merge: true })
    .catch((e) => revisarRechazo(ref, hora, e));
}

export function borrar(col, id) {
  guardar(col, id, { borrado: true });
}

// Si las reglas rechazaron el cambio porque otro dispositivo cambió
// lo mismo después, es lo esperado (gana el más reciente). Si no, avisa.
async function revisarRechazo(ref, hora, error) {
  if (error.code === 'permission-denied') {
    try {
      const actual = await getDocFromServer(ref);
      if ((actual.get('actualizado') ?? 0) > hora) return;
    } catch {
      // sin permiso ni para leer: reglas mal puestas, se avisa abajo
    }
  }
  avisar(`No se guardó un cambio (${error.code || error.message}).`);
}

// Llama fn(lista, estado) cada vez que cambia la colección.
// lista: todos los documentos, también los de `borrado: true`
// (quien los usa decide; p. ej. una repetición borrada no se revive).
// estado: 'pendiente' | 'local' | 'ok'.
// Regresa la función para dejar de escuchar.
export function escuchar(col, fn) {
  const ref = collection(db, 'v2', uid(), col);
  const opciones = { includeMetadataChanges: true };
  return onSnapshot(ref, opciones, (snap) => {
    const lista = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const m = snap.metadata;
    const estado = m.hasPendingWrites ? 'pendiente'
      : m.fromCache ? 'local' : 'ok';
    fn(lista, estado);
  }, (e) => avisar(`No se pudo leer ${col} (${e.code || e.message}).`));
}

// Promesa que se cumple cuando todo lo pendiente ya subió.
export const subido = () => waitForPendingWrites(db);
