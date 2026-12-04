// Servidor local para las pruebas (sirve la carpeta del repo).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const RAIZ = process.cwd();
const PUERTO = 5173;
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};

createServer(async (req, res) => {
  let ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (ruta.endsWith('/')) ruta += 'index.html';
  const archivo = normalize(join(RAIZ, ruta));
  if (!archivo.startsWith(RAIZ)) return res.writeHead(403).end();
  try {
    const cuerpo = await readFile(archivo);
    const tipo = TIPOS[extname(archivo)] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': tipo }).end(cuerpo);
  } catch {
    res.writeHead(404).end('No existe');
  }
}).listen(PUERTO, () => console.log(`http://localhost:${PUERTO}`));
