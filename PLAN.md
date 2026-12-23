# Plan — Nofakebreak (la v2 del Temporizador de David)

Decidido el 4 dic 2026. Se rehace la app desde cero con nombre nuevo: **Nofakebreak**. Repo: `Pericancls/Nofakebreak`, link: https://pericancls.github.io/Nofakebreak/ **No se copia código de la v1**: solo se reutilizan las reglas y lecciones que están en este archivo.

## Para qué sirve (lo que de verdad usa David)

1. **Organizar la semana.**
2. **Ser consciente de lo que hace en su día.**

Todo lo que no ayude a una de estas dos cosas se queda fuera. Regla extra: la app no debe ser fuente de distracción.

---

## Funciones

### Planear
- **Actividades con fecha:** hoy y fechas futuras.
- **Backlog:** lo que está en espera, sin fecha.
- **📅 Agendadas (22 dic 2026):** botón en el backlog que lo cambia por todo lo que ya tiene fecha (hoy en adelante), por categoría y en orden de tiempo. De una 🔁 solo sale la siguiente; ahí no se suelta nada.
- **Dejar picado "Agregar" 5 segundos (23 dic 2026):** (o el + del backlog) abre el editor con lo ya escrito para ponerle más detalle; se crea hasta "Guardar".
- **Minimizar categorías:** clic en el título (backlog y Agendadas); se recuerda en cada dispositivo.
- **Deslizar para mover:** a la derecha → mañana; a la izquierda → backlog.
- **Tareas rápidas ⚡:** solo se palomean, sin cronómetro.
- **Recurrentes 🔁:** días de la semana, día del mes, "1er/2º/último lunes…".
- **Pasos (nuevo):** cada actividad puede tener una lista de pasos. Antes de ▶ se muestran para decirlos en voz alta (hipótesis de David: así es más fácil empezar).

### Horario del día (proyección)
- El día empieza en max(ahora, 5:00 am).
- Las actividades **con hora** van fijas.
- Las que **no tienen hora** llenan los huecos en el orden de la lista y se brincan los bloques fijos.
- Una actividad con hora que ya se empezó se toma como adelantada y se acomoda como una sin hora.
- **🔒 Candado:** solo hay aviso rojo si algo choca con un bloque con candado. Lo que no tiene candado puede ir en paralelo.
- **🚗 Traslado:** agrega 30 min antes (bloque rojo) y le pone candado. Todo lo que tenga "traslado" en el nombre lleva candado por defecto.

### Cronómetro (se quitó el 17 dic 2026)
- David ya no lo usaba: se quitaron ▶ Empezar, la barra de lo que corre, voz y alarma, los pasos antes de ▶ y los **botones rápidos**. Los bloques ya registrados se quedan (se ven en el Registro).

### Registro
- Calendario de días y **línea de 24 h** con lo que sí se hizo.
- Lo que se planeó y no se hizo se ve en el mismo día.
- **Editar bloques** tocándolos (hora de inicio y fin).

### Calendario
- "Agregar al Calendario" para actividades con hora (.ics con alarma). Recurrentes con RRULE.
- Calendario suscrito (📅 del pie): todo lo que tiene hora sale solo en el Calendario del iPhone (o Outlook). Lo arma el robot en un gist secreto de GitHub.

### Notificaciones
- 30 min antes de cada actividad con hora.
- Si lleva un rato sin nada corriendo (6:00–22:30, lun–sáb, máx. 1 por hora).

### Medir (todo automático, sin botones extra; en gráficas, no texto)
1. **Veces que se movió** cada actividad (cambio de fecha o a backlog). Las que se mueven 3+ veces se marcan como candidatas a desglosar en pasos.
2. **Hipótesis de los pasos:** actividades con pasos vs sin pasos → % terminadas y veces movidas.
3. **Hecho vs planeado** del día (barra por día).
4. **Tiempo registrado** del día entre 5:00 y 23:00.
5. **Hábitos sin capturar:** hora de dormir (fin de la última actividad del día) y ejercicio (su botón rápido).
6. **Revisión semanal:** una pantalla con la semana en gráficas, lo que más se movió y el backlog. Sirve para organizar la siguiente.
- Cada gráfica lleva la línea del promedio (constancia).

### Se quitó (no volver a meter sin que David lo pida)
"¿Necesitas tiempo extra?", notas por actividad, notas del día, vista semana/mes (Panorámica), cuadro de fin de semana, descanso automático al terminar, temporizador libre 5–60, pasar solas las pausadas a hoy, reset ↺, chips de freno, reportes viejos (Pareto, carta I-MR), contador de botones, tiempo extra automático, cronómetro (▶, voz y alarma), botones rápidos (bañarme, comida, ejercicio, descanso).

Nota: "reset ↺" de arriba era el de la v1; el ↺ Reset actual (sin hora y a 30 min, v21/v24) lo pidió David el 17 dic 2026.

---

## Sincronización (requisito: tiene que ser buena)

El problema de la v1: cada dispositivo sube **todo el documento** y al recibir **reemplaza** el registro completo. Un dispositivo desfasado puede borrar datos de otro.

En la v2:
- Firestore con **un documento por cosa**: `v2/{uid}/actividades/{id}`, `v2/{uid}/bloques/{id}`, `v2/{uid}/recurrentes/{id}`, `v2/{uid}/rapidos/{id}`, `v2/{uid}/estado/corriendo`.
- Cada documento lleva `actualizado` (hora del cambio). Cambios a cosas distintas se juntan; a la misma, gana el más reciente.
- **Borrado suave:** `borrado: true`, nunca se borra el documento. Así un dispositivo viejo no lo revive ni lo pierde.
- Caché sin internet de Firestore activada: funciona offline y se junta al reconectar.
- **Prueba obligatoria antes de publicar:** dos dispositivos simulados, sin internet, editando al mismo tiempo; al reconectar no se pierde nada.
- Mismo proyecto de Firebase que la v1, en el espacio `v2/` aparte; la v1 no se entera. Hay que agregar las reglas de seguridad de `v2/{uid}/**` en la consola de Firebase (David).

## Historial (volver a empezar sin perder nada)
- El registro viejo se importa **como archivo**: se ve en el calendario del Registro, pero **no cuenta en métricas**. Las métricas empiezan el primer día de la v2.
- Backlog, recurrentes y plan futuro de la v1: la primera vez que se abre la v2 salen en una lista y David palomea lo que sigue vivo. Lo demás queda archivado, no se borra.

---

## Cómo se construye

- **Repositorio nuevo y limpio** (`Nofakebreak`): nada de la v1 adentro. La v1 (`Temporizador`) sigue funcionando en su link mientras tanto.
- Nofakebreak se prueba y se usa en su propio link: https://pericancls.github.io/Nofakebreak/
- **El cambio:** cuando David la apruebe, instala Nofakebreak en la pantalla de inicio del iPhone (y quita el ícono viejo) y activa sus notificaciones. El repo `Temporizador` se archiva en GitHub (solo lectura, no se borra) y su robot de avisos se apaga.
- Las notificaciones usan un robot en GitHub Actions; hay que poner los secretos `FIREBASE_SA` y `VAPID_PRIVATE` en el repo nuevo (David).

### Reglas del código
- JavaScript sin frameworks, con módulos (`import`/`export`), sin variables globales ni `onclick` en el HTML.
- Archivos chicos por tema; líneas cortas y legibles.
- Pruebas con Playwright **guardadas en el repo** (`tests/`), corriendo antes de cada publicación.
- Una versión publicada por tanda de cambios, no 40 al día.

### Fases (cada una se prueba en el iPhone)
1. **Base:** app instalable, login con Google, sincronización por documento + prueba de dos dispositivos.
2. **Planear:** actividades, fechas, backlog, deslizar, tareas rápidas, recurrentes, pasos.
3. **Horario del día:** proyección, candado, traslado.
4. **Cronómetro:** bloques, `+mm:ss`, botones rápidos, 2 a la vez, voz y alarma, recuperar.
5. **Registro:** línea de 24 h, editar bloques.
6. **Calendario y notificaciones.**
7. **Historial:** importar de la v1 + lista para palomear pendientes.
8. **Medir:** gráficas y revisión semanal.
9. **Cambio:** instalar Nofakebreak en el iPhone y archivar la v1.

---

## Lecciones de la v1 (no repetir)
- No reescribir `innerHTML` de elementos con clic cada segundo: se pierden los clics. Actualizar solo el texto.
- Un aviso (toast) oculto necesita `pointer-events:none` o bloquea clics en Windows.
- En iPhone la fila de actividad se aprieta: los botones van debajo del nombre.
- **Calendario:** en iPhone/iPad abrir directo la tarjeta con data URL `text/calendar`. Recurrentes sin fin **sin** `UNTIL` (Outlook rechaza `UNTIL 9999`).
- Login en Safari: si sale `auth/popup-blocked`, explicar cómo apagar "Bloquear ventanas".
- No agregar tiempo automático a las actividades.
- La app se usa en iPhone (principal), iPad y compu Windows con Chrome; probar en tamaño iPhone (393×852) y compu (1400×900).

## Cómo trabajar con David
Español mexicano informal, respuestas cortas legibles en iPhone, gráficas en vez de texto. Pide algo claro → se hace, se prueba y se publica. No borrar funciones ni datos sin confirmarlo con él. Corregirlo si algo choca con "organizar la semana / ser consciente del día / no distraer".
