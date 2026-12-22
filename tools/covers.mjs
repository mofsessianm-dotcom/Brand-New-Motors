// Photographs the three Playgama covers from tools/covers.html at their exact sizes.
// Needs the local server (npm start). Usage: node tools/covers.mjs [output folder]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] || 'dist/covers';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
for (const [name, w, h] of [['landscape', 1920, 1080], ['portrait', 1080, 1920], ['square', 800, 800]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await page.goto(`http://localhost:8080/tools/covers.html?w=${w}&h=${h}`);
  await page.waitForSelector('body[data-ready="1"]');
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(out, `cover-${name}.png`), clip: { x: 0, y: 0, width: w, height: h } });
  await page.close();
  console.log(`${name}: ${w}x${h}`);
}
await browser.close();
