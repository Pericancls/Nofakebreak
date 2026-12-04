# Nofakebreak — guía para Claude

**Fuente de verdad: `PLAN.md`.** Léelo antes de cambiar algo.

## David
Dueño de PICUM (carpintería) y estudiante de maestría. Usa la app en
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
- Probar en tamaño iPhone (393×852) y compu (1400×900).

## Pruebas (obligatorias antes de publicar)
```
powershell -ExecutionPolicy Bypass -File herramientas/probar.ps1
```
Usa Node y Java portátiles en `%LOCALAPPDATA%\nofakebreak-tools` y los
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
