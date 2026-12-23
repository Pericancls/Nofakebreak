# Nofakebreak — guía para Claude

**Fuente de verdad: `PLAN.md`.** Léelo antes de cambiar algo.

## David
Dueño de PICUM (carpintería). Terminó la maestría (dic 2026). Usa la app en
iPhone (principal), iPad y compu Windows con Chrome.

## Para qué es la app
1. Organizar la semana. 2. Ser consciente de lo que hace en su día.
Lo que no ayude a eso se queda fuera. La app no debe distraer.

## Cómo trabajar con él
- Español mexicano informal. Respuestas cortas, legibles en iPhone.
- Gráficas en vez de texto cuando se pueda.
- Pide algo claro → se hace, se prueba y se publica.
- **No borrar funciones ni datos sin confirmarlo con él.**
- Corrígelo si algo choca con "organizar la semana / ser consciente
  del día / no distraer".
- Lo que está en "Se quitó" (PLAN.md) no se vuelve a meter sin que
  él lo pida.

## Código
- JS sin frameworks, módulos ES, sin globales ni `onclick` en HTML.
- Archivos chicos por tema, líneas cortas.
- Datos: un documento por cosa en `v2/{uid}/<colección>/{id}`, con
  `actualizado` (ms) y borrado suave `borrado: true`. Usa siempre
  `js/datos.js` (`guardar`, `borrar`, `escuchar`); nunca `setDoc`
  directo. Gana el más reciente: lo hacen cumplir `firestore.rules`.
- Lecciones de la v1: ver PLAN.md (no reescribir `innerHTML` cada
  segundo, toast oculto con `pointer-events:none`, etc.).
- Probar en tamaño iPhone (393×852), iPad horizontal (1180×820,
  tres columnas) y compu (1400×900).

## Dónde va cada cosa
```
index.html            estructura de pantallas (sin lógica)
css/base.css          colores, botones, barra, toast
css/<pantalla>.css    un archivo por pantalla (plan, editor…)
js/main.js            arranque: sesión → abre las pantallas
js/nucleo/            Firebase, login, datos (sync), service worker
js/util/              DOM y fechas (sin pantalla)
js/ui/                piezas comunes: nube (sync), toast,
                      picado.js (dejar picado "Agregar" 5 s →
                      editor de una nueva, aún sin crear)
js/plan/              fase 2 Planear:
  reglas.js listas.js   lógica pura (se prueba en Node)
  acciones.js estado.js datos del plan (escriben/leen vía nucleo)
  agendadas.js          📅 lo pendiente de hoy en adelante, en orden
                        (pura); con el botón se ve en vez del backlog,
                        por categoría. De una 🔁 solo la siguiente
  minimizar.js          categorías cerradas con clic en su título
                        (localStorage, por dispositivo)
  vista.js dias.js fila.js deslizar.js editor.js   pantalla
  soltar.js duracion.js  arrastrar (backlog/día/horario) con mouse
                        y "¿cuánto dura?" al soltar en el horario
  levantar.js           lo mismo con el dedo (presionar y mover)
  orden.js lugar.js     orden de la lista (pura: como el día) y
                        dónde cae al reordenar
  acomodar.js           ↺ reset (sin hora y 30 min; no 🔒 ni 🔁) y
                        hora que toma al soltar en la lista (pura)
  categorias.js         color de cada categoría (pura)
  chips-cat.js          casillas de categoría (bajo "Agregar" y
                        en el editor; "+ Nueva" deja escribir)
js/horario/           fase 3 Horario del día:
  proyeccion.js         lógica pura (dónde cae cada bloque)
  vista.js              pantalla (bloques, línea de "ahora")
  alto.js               mide el alto para llegar al fondo de la pantalla
js/crono/             lo que queda del cronómetro (se quitó el 17 dic
                      2026, con los botones rápidos):
  tiempo.js             lógica pura (tiempo de los bloques)
  acciones.js           cerrar lo abierto y mover bloques (Registro)
js/registro/          fase 5 Registro:
  dia.js                lógica pura (tramos por día, calendario, horas)
  vista.js editor.js    pantalla y editor de bloque
js/calendario/        fase 6: ics.js (pura) y abrir.js (.ics);
                      feed.js (pura) y suscribir.js (📅 del pie)
js/avisos/            fase 6: cuales.js (pura, la usa el robot),
                      suscribir.js (🔔), llave.js (VAPID pública)
js/historial/         fase 7: v1.js (pura) e importar.js (lista)
js/medir/             fase 8 Semana: calculo.js (pura), graficas.js
                      (SVG/HTML sin librerías), vista.js
js/objetivos/         🎯 3 objetivos de la semana + 🏃 días de
                      ejercicio (franja fija arriba): semana.js
                      (pura) y vista.js
js/ui/pantallas.js    pestañas Planear · Registro · Semana
js/semillas/          precargas de una sola vez (ids fijos, no
                      duplican ni reviven lo borrado): dic-4.js,
                      dic-10.js (plan del 10–23 dic), faltan.js
robot/                avisos.mjs y calendario.mjs (GitHub Actions,
                      ~cada hora, .github/workflows/avisos.yml);
                      prueba.mjs, prueba-calendario.mjs
tests/                Playwright; tests/unidad/ = lógica pura
herramientas/         probar, versión, íconos, capturas
```
Cada fase nueva va en su carpeta (`js/horario/`, `js/crono/`…) con
la misma división: lógica pura / datos / pantalla.

## Datos (Firestore `v2/{uid}/…`)
- `actividades/{id}`: nombre, fecha (`AAAA-MM-DD` o null = backlog),
  rapida, hora, duracion (min), pasos [texto], hecha, hechaEn,
  categoria (texto), candado (null = automático: sí si es traslado
  o dice "traslado"), traslado (30 min antes), movidas (contador,
  para medir), orden, creado, estrella (★ en el backlog: para esta
  semana; va primero en su categoría), descanso (💤 día de descanso
  de ejercicio: tachada en azul, no se hizo pero vale; máx. 2 días por
  semana, `DESCANSOS` en `js/objetivos/semana.js`; no ocupa horario
  ni manda avisos).
- `recurrentes/{id}`: plantilla 🔁 (los `CAMPOS_PLANTILLA` de
  `js/plan/listas.js` + regla, desde). Sus días son "virtuales" hasta que se tocan;
  entonces se crea `actividades/{rec}_{fecha}` con `rec` e `instancia`.
  `dia` ({ hora, duracion }) en esa actividad = solo ese día (gana
  sobre la plantilla); lo pone acomodar desde la lista.

- `bloques/{id}`: tramo de tiempo (del cronómetro, ya quitado):
  actividad, nombre, fecha, inicio, fin (ms; `null` = quedó abierto;
  palomear la actividad lo cierra). Se ven y se mueven en el Registro.
- `rapidos/{id}`: botones rápidos (ya no se usan ni se leen; los datos
  se quedan).
- `categorias/{slug}`: { nombre, color, creado }. Se crea sola (primer
  color libre de `PALETA` en `js/plan/categorias.js`) al usar una
  categoría; mientras exista, su sección se queda en el backlog
  aunque esté vacía.
  Al agregar la categoría es obligatoria (casillas; "Otros" siempre
  está, al final). En el editor sí se puede quitar.
- `objetivos/{lunes}`: { lista: [3 textos], meta (días de ejercicio,
  5 por defecto) }. El domingo se editan los de la semana que viene.
  Cuenta como ejercicio lo hecho (o cronometrado) que se llame
  "ejercicio" o sea de la categoría "Ejercicio".
- `suscripciones/{id}`: Web Push de cada dispositivo (endpoint,
  p256dh, auth). `avisos/{id}`: lo que el robot ya mandó (fecha).
- `calendario/feed`: calendario del iPhone. La app pone `pedido`;
  el robot deja `url` (gist secreto), `gist`, `firma`, `hash`.
- `historial/{fecha}`: registro de la v1 como archivo ({bloques}).
  Se ve en el Registro (gris) y NO cuenta en métricas.
  `importacion/v1`: { hecho } para no volver a preguntar.
- La v1 se lee (nunca se escribe) de `users/{uid}`
  (`js/nucleo/v1.js`; en el emulador: `v2/{uid}/pruebas/v1`).

## Avisos y calendario (fase 6)
Robots en GitHub Actions (`.github/workflows/avisos.yml`).
Secretos del repo:
- `FIREBASE_SA` (JSON de cuenta de servicio): **ya está** (7 dic 2026).
- `GIST_TOKEN` (token de GitHub solo con permiso `gist`): **ya está**.
- `VAPID_PRIVATE` (para avisos 🔔): falta. La privada está en
  `%LOCALAPPDATA%\nofakebreak-tools\VAPID_PRIVATE.txt`, nunca en
  el repo.
Sin su secreto, cada robot no hace nada.

Calendario del iPhone (`robot/calendario.mjs`): sube el .ics (30
días atrás a 120 adelante) a un gist secreto; David ya está
suscrito en el iPhone (7 dic 2026) y funciona. Solo rehace si
cambió algo (3 lecturas por vuelta).

Ojo: el cron dice cada 5 min, pero GitHub lo corre más o menos
**cada hora**. Un cambio tarda hasta ~1 h en llegar al calendario
(y los avisos llegarían tarde). Arreglo platicado, sin hacer: que
cron-job.org dispare `workflow_dispatch` cada 5 min.
Avisos lee solo lo de hoy (podría correr ~288 veces al día; cuidar
las lecturas de Firestore).

## Horario (fase 3)
Día visible 6:00–24:00 (David lo pidió así; el plan decía 5:00).
Sin duración = 40 min (⚡ = 15). Solo para acomodar: no se guarda.
Lo que pasa de medianoche sigue en la madrugada (otro tono, hasta las
6:00). En la lista, el lugar manda: al soltar toma la hora que le
toca y recorre las de abajo; las 🔒 no se mueven en la lista.
Constantes en `js/horario/proyeccion.js`.

## Pruebas (obligatorias antes de publicar)
```
powershell -ExecutionPolicy Bypass -File herramientas/probar.ps1
```
Capturas para revisar a ojo: `herramientas/capturas.mjs` (ver
cabecera). Usa Node y Java portátiles en `%LOCALAPPDATA%\nofakebreak-tools` y los
emuladores de Firebase (Firestore + Auth). Si falta: `npm install` y
`npx playwright install chromium` con ese Node en el PATH.

## Publicar
1. `npm run version` (sube `VERSION` y todos los `?v=N`).
2. Correr las pruebas.
3. Commit + push a `main` (GitHub Pages publica desde `main` / raíz).
4. Verificar `origin/main` y darle a David
   `https://pericancls.github.io/Nofakebreak/?v=N`.
Una versión por tanda de cambios, no 40 al día.

## Reglas de Firestore
Viven en `firestore.rules`. Si cambian, David las pega a mano en la
consola de Firebase (no tocar la consola). Se agrega el bloque
`match /v2/...` **sin quitar** las reglas de la v1.
