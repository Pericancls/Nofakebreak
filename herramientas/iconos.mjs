// Genera los PNG de iconos/ a partir de iconos/icono.svg.
// Uso: node herramientas/iconos.mjs
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';

const svg = readFileSync('iconos/icono.svg', 'utf8');
const navegador = await chromium.launch();
for (const lado of [180, 192, 512]) {
  const p = await navegador.newPage({
    viewport: { width: lado, height: lado },
  });
  const img = svg.replace('<svg ', `<svg width="${lado}" height="${lado}" `);
  await p.setContent(`<body style="margin:0">${img}</body>`);
  await p.screenshot({ path: `iconos/icono-${lado}.png` });
}
await navegador.close();
