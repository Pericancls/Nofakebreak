// Lo que David pidió precargar el 4 dic 2026 (backlog por categoría
// y su horario de ese día). Solo datos; lo carga semillas/cargar.js.
const BACKLOG = {
  'Boda': [
    'Preguntar por los anillos de matrimonio',
    'Revisar mesas de regalos',
    'Confesarse',
    'Despedida con amigos',
    'Despedida con familia',
  ],
  'PICUM – Clientes': [
    'Escritorio Iván',
    'Escritorio Alessa',
    'Percheros Ale Durán',
    'Cabecera mamá',
    'Steps de Coco',
  ],
  'PICUM – Ventas y negocio': ['Redes PICUM', 'Arreglar taller'],
  'Casa': [
    'Arreglar fugas del baño',
    'Mantenimiento de regadera y excusado',
    'Limpiar baño exterior',
  ],
  'Personal': ['Organizar finanzas'],
};

const DIA = '2026-12-04';
const HORARIO = [
  { hora: '08:00', nombre: 'Ejercicio', hecha: true },
  { hora: '09:15', nombre: 'Bañarse y desayunar', duracion: 45 },
  { hora: '10:00', nombre: 'Terminar nofakebreaks', duracion: 60 },
  { hora: '11:00', nombre: 'Ordenar baño y cuarto', duracion: 30 },
  {
    hora: '11:30', duracion: 60,
    nombre: 'Tintorería y templo: llevar traje y preguntar '
      + 'hoja de amonestaciones',
  },
];

// [{ id, campos, hasta }]: `hasta` = último día en que tiene sentido
// cargarla (el horario de un día ya pasado no se carga).
export function semilla(base) {
  const lista = [];
  let n = 0;
  for (const [categoria, nombres] of Object.entries(BACKLOG)) {
    for (const nombre of nombres) {
      lista.push({
        id: `semilla-4dic-b${n}`,
        campos: { nombre, categoria, fecha: null, orden: base + n },
      });
      n++;
    }
  }
  HORARIO.forEach((h, i) => {
    const campos = { ...h, fecha: DIA, orden: base + 100 + i };
    if (h.hecha) campos.hechaEn = new Date(2026, 11, 4, 8, 40).getTime();
    lista.push({ id: `semilla-4dic-h${i}`, campos, hasta: DIA });
  });
  return lista.map((s) => ({
    ...s,
    campos: {
      rapida: false, hecha: false, movidas: 0, pasos: [], creado: base,
      ...s.campos,
    },
  }));
}

// Las que faltan: no existen (ni borradas) y aún tienen sentido.
export function faltan(lista, actividades, hoyT) {
  const hay = new Set(actividades.map((a) => a.id));
  return lista.filter((s) => !hay.has(s.id) && (!s.hasta || hoyT <= s.hasta));
}
