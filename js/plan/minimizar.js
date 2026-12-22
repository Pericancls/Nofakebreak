// Categorías minimizadas (backlog y 📅 agendadas): un clic en el título
// esconde o muestra sus actividades. Se recuerda en este dispositivo.
const GUARDADAS = 'nofakebreak.minimizadas'; // JSON: [nombres]

const cerradas = new Set(leer());

function leer() {
  try {
    return JSON.parse(localStorage.getItem(GUARDADAS)) ?? [];
  } catch {
    return [];
  }
}

const recordar = () =>
  localStorage.setItem(GUARDADAS, JSON.stringify([...cerradas]));

export const minimizada = (categoria) => cerradas.has(categoria);

export function alternar(categoria) {
  if (!cerradas.delete(categoria)) cerradas.add(categoria);
  recordar();
}

export function abrirCategoria(categoria) {
  if (cerradas.delete(categoria)) recordar();
}
