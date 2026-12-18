// Categorías con color (lógica pura, se prueba en Node).
// Un documento por categoría: categorias/{slug} = { nombre, color,
// creado }. Mientras exista (sin `borrado`) su sección se queda en el
// backlog aunque se vacíe. Las que se usan y no tienen documento se
// crean solas con el primer color libre.

// Se distinguen sobre el fondo oscuro; ninguno es el verde de la app
// ni el rojo de avisos.
export const PALETA = [
  '#6ea8fe', // azul
  '#f0a35e', // naranja
  '#b18cf2', // morado
  '#4cc3c9', // turquesa
  '#f07ab0', // rosa
  '#d9c45b', // amarillo
  '#9bd15f', // lima
  '#c99a74', // café
];

// "PICUM – Clientes" → "picum-clientes" (mismo id en todos los
// dispositivos: dos que la crean a la vez escriben el mismo documento).
export function slug(nombre) {
  return nombre.trim().toLowerCase().normalize('NFD')
    .replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'categoria';
}

const vivas = (docs) => (docs ?? []).filter((c) => !c.borrado);

// Nombres de las categorías guardadas (las que se quedan en el backlog).
export const guardadas = (docs) => vivas(docs).map((c) => c.nombre);

// Siempre se puede elegir (lo que no cae en ninguna otra).
export const OTROS = 'Otros';

// Para elegir (casillas): las guardadas y las que se usan, sin
// repetir, en orden alfabético; "Otros" siempre, al final.
export function paraElegir(usadas, docs) {
  const todas = [...guardadas(docs), ...usadas]
    .map((n) => n?.trim()).filter((n) => n && n !== OTROS);
  return [...new Set(todas)].sort((a, b) => a.localeCompare(b, 'es'))
    .concat(OTROS);
}

// nombre → color (las guardadas).
export function colores(docs) {
  return new Map(vivas(docs).map((c) => [c.nombre, c.color]));
}

// Las que se usan (nombres, en orden) y no tienen documento:
// [{ id, nombre, color }]. Un documento borrado no se revive.
export function nuevas(usadas, docs) {
  const hay = new Set((docs ?? []).map((c) => c.id));
  const ocupados = vivas(docs).map((c) => c.color);
  const r = [];
  for (const nombre of usadas) {
    const id = slug(nombre);
    if (hay.has(id) || r.some((x) => x.id === id)) continue;
    const libre = PALETA.find((p) => !ocupados.includes(p))
      ?? PALETA[(ocupados.length) % PALETA.length];
    ocupados.push(libre);
    r.push({ id, nombre, color: libre });
  }
  return r;
}
