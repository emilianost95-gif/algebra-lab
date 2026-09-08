/**
 * Captura pantallas de la app ya construida, para revisión visual.
 * Uso:  npm run build  &&  node scripts/screenshots.mjs
 */
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
const OUT = new URL('../.screenshots/', import.meta.url).pathname;
const PORT = 4321;

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf',
  '.svg': 'image/svg+xml', '.json': 'application/json',
};

const server = createServer(async (req, res) => {
  const path = decodeURIComponent((req.url ?? '/').split('?')[0].split('#')[0]);
  let file = join(DIST, path === '/' ? 'index.html' : path);
  if (!existsSync(file)) file = join(DIST, 'index.html');
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end('not found');
  }
});

await mkdir(OUT, { recursive: true });
await new Promise((r) => server.listen(PORT, r));

const browser = await chromium.launch({
  args: ['--no-sandbox'],
  ...(existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}),
});

const shots = [
  ['inicio', '#/', 1440, 900],
  ['tema-ecuaciones', '#/tema/ecuaciones', 1440, 1400],
  ['tema-factorizacion', '#/tema/factorizacion', 1440, 1200],
  ['profe', '#/profe', 1440, 900],
  ['explorar', '#/explorar', 1440, 1400],
  ['errores', '#/errores', 1440, 900],
  ['ejercicios', '#/ejercicios', 1440, 900],
  ['glosario', '#/glosario', 1440, 900],
  ['progreso', '#/progreso', 1440, 1100],
  ['movil-inicio', '#/', 390, 844],
];

for (const [name, hash, w, h] of shots) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(`http://localhost:${PORT}/${hash}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  await page.screenshot({ path: join(OUT, `${name}.png`), fullPage: false });
  if (errors.length) console.log(`⚠ ${name}:`, errors.slice(0, 3).join(' | '));
  else console.log(`✓ ${name}`);
  await page.close();
}

await browser.close();
server.close();
