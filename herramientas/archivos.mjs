// Lista los archivos de la app que llevan ?v=N (js/** y css/**).
import { readdirSync } from 'node:fs';

export function listar(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? listar(`${dir}/${e.name}`) : [`${dir}/${e.name}`]);
}

export const archivosApp = () => [...listar('js'), ...listar('css')];
