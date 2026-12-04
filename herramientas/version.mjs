// Sube la versión: VERSION en js/version.js y sw.js, y todos los ?v=N.
// Uso: npm run version
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const leer = (f) => readFileSync(f, 'utf8');
const actual = Number(leer('js/version.js').match(/VERSION = (\d+)/)[1]);
const nueva = actual + 1;

const js = readdirSync('js').map((f) => `js/${f}`);
for (const f of ['index.html', 'sw.js', ...js]) {
  const antes = leer(f);
  const despues = antes
    .replaceAll(`?v=${actual}`, `?v=${nueva}`)
    .replace(`VERSION = ${actual};`, `VERSION = ${nueva};`);
  if (despues !== antes) writeFileSync(f, despues);
}
console.log(`Versión ${actual} → ${nueva}`);
