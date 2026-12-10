// Qué falta cargar de una precarga (lógica pura, se prueba en Node).
// lista: [{ col = 'actividades', id, campos, hasta }]
// datos: { actividades, plantillas (Map), objetivos }

// Ids que ya existen en cada colección (también los borrados: así no
// se revive lo que David borró ni se duplica en otro dispositivo).
function existentes(datos) {
  return {
    actividades: new Set(datos.actividades.map((a) => a.id)),
    recurrentes: new Set(datos.plantillas.keys()),
    objetivos: new Set((datos.objetivos ?? []).map((o) => o.id)),
  };
}

// Las que faltan: no existen y aún tienen sentido (hasta ≥ hoy).
export function faltan(lista, datos, hoyT) {
  const hay = existentes(datos);
  return lista.map((s) => ({ col: 'actividades', ...s }))
    .filter((s) => !hay[s.col]?.has(s.id) && (!s.hasta || hoyT <= s.hasta));
}
