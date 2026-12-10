// Plan que David pidió precargar el 9 dic 2026: ejercicio 🔁 desde el
// jue 10, tareas del 10 al 23 dic y los 🎯 objetivos de esa semana.
// Solo datos; lo carga semillas/cargar.js.
const P = 'plan-10dic';
const DESDE = '2026-12-10';
const EJ = 'Ejercicio';

// 0 = dom … 6 = sáb. Sin duración = libre.
const EJERCICIO = [
  { nombre: 'CrossFit', dias: [1, 3, 5], duracion: 60, candado: true },
  { nombre: 'Carrera larga', dias: [0], duracion: null, candado: true },
  {
    nombre: 'Comodín: correr 8-10 km + estiramientos',
    dias: [2, 4, 6], duracion: 60, candado: false,
  },
];

const PICUM_C = 'PICUM – Clientes';
const PICUM_V = 'PICUM – Ventas y negocio';
const COTI = 'Cotización del cliente atrasado';
const CASA_AMIGA = 'Cotización casa de mi amiga';
const PAPAS = 'Proyecto de mis papás';
const PICUM = 'Bloque de trabajo PICUM / buscar clientes';

// fecha → [hora, minutos, nombre, categoría]
const TAREAS = {
  '2026-12-10': [
    ['09:00', 15, 'Mensaje al cliente atrasado: disculpa + fecha de '
      + 'entrega de cotización', PICUM_C],
    ['09:30', 10, 'Agendar cita con psicólogo', 'Personal'],
    ['10:00', 15, 'Mensaje al prospecto de consultoría para agendar '
      + 'llamada', 'Trabajo'],
    ['10:30', 120, 'Terminar de limpiar el taller', PICUM_V],
    ['16:00', 120, `${COTI} (parte 1)`, PICUM_C],
  ],
  '2026-12-11': [
    ['09:00', 120, `${COTI} (terminar y enviar)`, PICUM_C],
    ['12:00', 120, 'Llevar carro: cambio de aceite y revisar llanta',
      'Personal'],
    ['16:00', 20, 'Definir fecha de despedida familiar con mi familia',
      'Boda'],
  ],
  '2026-12-12': [
    ['09:00', 180, `${PAPAS} (avance)`, PICUM_C],
    ['13:00', 60, 'Pendientes de la boda', 'Boda'],
  ],
  '2026-12-13': [
    ['18:00', 90, 'Preparar comida de la semana', 'Personal'],
  ],
  '2026-12-14': [
    ['09:00', 150, `${CASA_AMIGA} (parte 1)`, PICUM_C],
    ['15:00', 120, 'Preparar lo que falta para el prospecto de '
      + 'consultoría', 'Trabajo'],
  ],
  '2026-12-15': [
    ['09:00', 120, `${CASA_AMIGA} (terminar y enviar)`, PICUM_C],
    ['15:00', 90, 'Actualizar CV', 'Trabajo'],
  ],
  '2026-12-16': [
    ['09:00', 180, `${PAPAS} (avance)`, PICUM_C],
    ['16:00', 60, 'Organizar despedida familiar (lugar, comida, '
      + 'invitados)', 'Boda'],
  ],
  '2026-12-17': [
    ['09:00', 180, `${PAPAS} (terminar)`, PICUM_C],
    ['15:00', 60, 'Actualizar LinkedIn', 'Trabajo'],
    ['16:00', 15, 'Mensaje a amigos para proponer fecha de despedida '
      + 'en enero', 'Boda'],
  ],
  '2026-12-18': [
    ['09:00', 60, 'Entregar proyecto a mis papás y cobrar $9,000',
      PICUM_C],
    ['11:00', 60, 'Hacer cuentas con mis papás', 'Personal'],
    ['16:00', 90, 'Ordenar mis finanzas: lista de gastos fijos y deudas',
      'Personal'],
  ],
  '2026-12-19': [
    ['10:00', 120, 'Pendientes de la boda', 'Boda'],
  ],
  '2026-12-20': [
    ['18:00', 90, 'Preparar comida de la semana', 'Personal'],
  ],
  '2026-12-21': [
    ['09:00', 180, PICUM, PICUM_V],
    ['13:00', 60, 'Mandar CV a 3 vacantes de ingeniero de calidad',
      'Trabajo'],
    ['16:00', 60, 'Despedida familiar: últimos detalles', 'Boda'],
  ],
  '2026-12-22': [['09:00', 180, PICUM, PICUM_V]],
  '2026-12-23': [['09:00', 180, PICUM, PICUM_V]],
};

// Semana del lun 7 dic (empieza el jue 10): meta 3 días de ejercicio
// (vie, dom y un comodín).
const OBJETIVOS = {
  semana: '2026-12-07',
  lista: [
    'Enviar la cotización al cliente atrasado',
    'Retomar contacto con el prospecto de consultoría',
    'Cumplir el plan de ejercicio',
  ],
  meta: 3,
};

// Minuto del día: así la lista del día sale en orden de hora.
const minuto = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));

// [{ col, id, campos, hasta }]: `hasta` = último día en que tiene
// sentido cargarla (lo de un día ya pasado no se carga).
export function semilla(base) {
  const lista = EJERCICIO.map((e, i) => ({
    col: 'recurrentes',
    id: `${P}-r${i}`,
    campos: {
      nombre: e.nombre, rapida: false, hora: '06:00',
      duracion: e.duracion, pasos: [], categoria: EJ,
      candado: e.candado, traslado: false,
      regla: { tipo: 'semana', dias: e.dias }, desde: DESDE,
      creado: base, orden: base + minuto('06:00'),
    },
  }));
  for (const [fecha, tareas] of Object.entries(TAREAS)) {
    tareas.forEach(([hora, duracion, nombre, categoria], i) => {
      lista.push({
        col: 'actividades',
        id: `${P}-${fecha}-${i}`,
        hasta: fecha,
        campos: {
          nombre, categoria, fecha, hora, duracion,
          rapida: false, hecha: false, movidas: 0, pasos: [],
          creado: base, orden: base + minuto(hora),
        },
      });
    });
  }
  lista.push({
    col: 'objetivos',
    id: OBJETIVOS.semana,
    hasta: '2026-12-13',
    campos: { lista: OBJETIVOS.lista, meta: OBJETIVOS.meta },
  });
  return lista;
}
