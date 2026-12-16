import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DIST = fileURLToPath(new URL('../dist', import.meta.url));
export const ROUTES = ['/', '/research/', '/about/', '/contact/', '/privacy/', '/terms/', '/team/adlin-seedon-dsouza/', '/research/farsight/', '/research/magnetite/', '/research/hardware-hacking-starter-pack/', '/research/dronesec-resources/'];

export function readPage(route) {
  const file = route === '/404' ? join(DIST, '404.html') : join(DIST, route, 'index.html');
  return readFileSync(file, 'utf8');
}

export function allHtmlFiles(dir = DIST) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return allHtmlFiles(p);
    return e.name.endsWith('.html') ? [p] : [];
  });
}
