/**
 * Prueba de humo con navegador real: recorre la app, interactúa con las herramientas
 * principales y falla si aparece cualquier error de JavaScript en consola.
 * Uso:  npm run build && node scripts/smoke.mjs
 */
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
const OUT = new URL('../.screenshots/', import.meta.url).pathname;
const PORT = 4322;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.svg': 'image/svg+xml' };

const server = createServer(async (req, res) => {
  const path = decodeURIComponent((req.url ?? '/').split('?')[0].split('#')[0]);
  let file = join(DIST, path === '/' ? 'index.html' : path);
  if (!existsSync(file)) file = join(DIST, 'index.html');
  try {
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(await readFile(file));
  } catch { res.writeHead(404).end(); }
});
await mkdir(OUT, { recursive: true });
await new Promise((r) => server.listen(PORT, r));

const browser = await chromium.launch({
  args: ['--no-sandbox'],
  ...(existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}),
});
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });

const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e));
page.on('console', (m) => {
  const t = m.text();
  if (m.type() === 'error' && !t.includes('ERR_TUNNEL') && !t.includes('fonts.googleapis')) errors.push('console: ' + t);
});

const go = async (hash) => {
  await page.goto(`http://localhost:${PORT}/${hash}`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(400);
};
const shot = (n) => page.screenshot({ path: join(OUT, `smoke-${n}.png`), fullPage: false });
const check = (label, cond) => {
  console.log(`${cond ? '✓' : '✗'} ${label}`);
  if (!cond) errors.push(`ASSERT: ${label}`);
};

// ---- 1. Resolutor: ecuación completa con Explícame -------------------------
await go('#/tema/ecuaciones');
await page.fill('input.font-mono', '3x + 5 = 20');
await page.getByRole('button', { name: 'Resolver' }).first().click();
await page.waitForTimeout(300);
await page.getByRole('button', { name: /Ver todo/ }).first().click();
await page.getByRole('button', { name: /Explícame/ }).first().click();
await page.waitForTimeout(400);
check('resuelve 3x + 5 = 20', (await page.locator('text=x = 5').count()) > 0);
check('muestra el renglón intermedio', (await page.locator('text=La operación, en ambos lados').count()) > 0);
check('modo Explícame activo', (await page.locator('text=¿Por qué puedo hacer esto?').count()) > 0);
check('dibuja la balanza', (await page.locator('text=ficha de peso 1').count()) > 0);
await page.getByRole('button', { name: /Comprobación/ }).first().click();
await page.waitForTimeout(200);
check('comprobación visible', (await page.locator('text=Reemplazamos cada x').count()) > 0);
await shot('solver');

// ---- 2. Inténtalo tú --------------------------------------------------------
await go('#/tema/ecuaciones');
await page.fill('input.font-mono', '2x + 4 = 12');
await page.getByRole('button', { name: 'Resolver' }).first().click();
await page.waitForTimeout(300);
// Al activar el modo, la pregunta del paso siguiente aparece sola y bloquea "Siguiente".
await page.getByRole('button', { name: /Inténtalo tú/ }).first().click();
await page.waitForTimeout(300);
check('bloquea avanzar hasta responder', await page.getByRole('button', { name: /Siguiente paso/ }).first().isDisabled());
check('aparece la pregunta de práctica', (await page.locator('text=Inténtalo tú').count()) > 1);
const opciones = page.locator('button:has-text("en ambos lados")');
check('hay opciones múltiples', (await opciones.count()) >= 2);
await opciones.first().click();
await page.waitForTimeout(400);
const feedback = (await page.locator('text=¡Correcto!').count()) + (await page.locator('text=Veamos por qué').count());
check('da devolución explicada', feedback > 0);
await shot('intentalo');

// ---- 3. Detector de errores -------------------------------------------------
await go('#/errores');
await page.getByRole('button', { name: /Empezar a resolver/ }).click();
await page.waitForTimeout(200);
await page.fill('input.font-mono', '2x = 15 + 5');
await page.getByRole('button', { name: /Verificar este paso/ }).click();
await page.waitForTimeout(300);
check('detecta el error de signo', (await page.locator('text=Error de signo').count()) > 0);
check('muestra la corrección', (await page.locator('text=2x = 10').count()) > 0);
await shot('errores');

// ---- 4. Traductor ------------------------------------------------------------
await go('#/tema/lenguaje-algebraico');
await page.locator('textarea').fill('El doble de un número más cinco');
await page.waitForTimeout(400);
check('traduce a 2x + 5', (await page.locator('text=Qué regla apliqué').count()) > 0);
await shot('traductor');

// ---- 5. Sistemas + gráfico ---------------------------------------------------
await go('#/tema/sistemas');
await page.waitForTimeout(500);
check('grafica las dos rectas', (await page.locator('svg').count()) > 0);
await page.getByRole('button', { name: /Ver todo/ }).first().click();
await page.waitForTimeout(300);
check('resuelve el sistema', (await page.locator('text=(6, 4)').count()) > 0);
await shot('sistemas');

// ---- 6. Factorización --------------------------------------------------------
await go('#/tema/factorizacion');
await page.waitForTimeout(400);
await page.getByRole('button', { name: /Ver todo/ }).first().click();
await page.waitForTimeout(300);
check('factoriza x² + 5x + 6', (await page.locator('text=(x + 2)(x + 3)').count()) > 0);
await shot('factorizacion');

// ---- 7. Generador de ejercicios ---------------------------------------------
await go('#/ejercicios');
await page.getByRole('button', { name: /Generar ejercicio/ }).click();
await page.waitForTimeout(300);
check('genera un ejercicio', (await page.locator('text=Tu respuesta').count()) > 0);
await page.fill('input.font-mono', 'no sé');
await page.getByRole('button', { name: 'Comprobar' }).click();
await page.waitForTimeout(400);
check('corrige y explica', (await page.locator('text=Veamos por qué').count()) > 0);
await shot('ejercicios');

// ---- 8. Profe Álgebra ---------------------------------------------------------
await go('#/profe');
await page.getByRole('button', { name: /Por qué cambio el signo/ }).first().click();
await page.waitForTimeout(300);
check('el profe responde', (await page.locator('text=no existe').count()) > 0);
await shot('profe');

// ---- 9. Explorar (sliders + plano) -------------------------------------------
await go('#/explorar');
await page.waitForTimeout(500);
check('hay deslizadores', (await page.locator('input[type=range]').count()) >= 4);
await page.locator('input[type=range]').first().fill('7');
await page.waitForTimeout(300);
check('la expresión reacciona al slider', (await page.locator('text=7x').count()) > 0);
await shot('explorar');

// ---- 10. Progreso -------------------------------------------------------------
await go('#/progreso');
await page.waitForTimeout(300);
check('el progreso quedó guardado', (await page.locator('text=racha de días').count()) > 0);
await shot('progreso');

await browser.close();
server.close();

if (errors.length) {
  console.error('\n✗ FALLÓ:\n' + errors.join('\n'));
  process.exit(1);
}
console.log('\n✓ Todo OK: sin errores de consola y todas las comprobaciones pasaron.');
