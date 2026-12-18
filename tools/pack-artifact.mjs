// Builds a copy of the game for a claude.ai artifact preview:  node tools/pack-artifact.mjs  ->  dist/artifact/
// The preview leaves out the Playgama Bridge (a third-party file), so the game runs on its own: saving is kept
// in memory only, ads are off, and the device counts as desktop. It is for trying the game, not for Playgama.
// It also leaves out the font files and loads the same Archivo cuts from Google Fonts, which artifact pages allow.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const out = join(root, 'dist', 'artifact');
if (existsSync(out)) rmSync(out, { recursive: true });
mkdirSync(out, { recursive: true });
const skip = /(^|\/)(\.gitkeep|\.DS_Store|Thumbs\.db|LICENCES\.md)$|\/assets\/fonts\/./;
for (const dir of ['css', 'js', 'assets']) cpSync(join(root, dir), join(out, dir), { recursive: true, filter: (src) => !skip.test(src) });
const manifest = join(out, 'js', 'data', 'asset-manifest.js');
writeFileSync(manifest, readFileSync(manifest, 'utf8').replace(/"fonts": \[[^\]]*\]/, '"fonts": []'));
const fonts = `<style>
    @font-face { font-family: "bnm-display"; src: url(https://fonts.gstatic.com/s/archivo/v25/k3k6o8UDI-1M0wlSV9XAw6lQkqWY8Q8EsJaRE-NWIDdgffTTtDRZ9xdp.woff2) format("woff2"); font-weight: 100 900; font-display: swap; }
    @font-face { font-family: "bnm-body"; src: url(https://fonts.gstatic.com/s/archivo/v25/k3kPo8UDI-1M0wlSV9XAw6lQkqWY8Q82sLydOxI.woff2) format("woff2"); font-weight: 100 900; font-display: swap; }
    html:root { --font-display: "bnm-display", system-ui, sans-serif; --font-body: "bnm-body", system-ui, sans-serif; }
  </style>`;

const search = 'A car-brand tycoon game. Design a logo and cars, hand-build them in a garage, then run a factory, '
  + 'test prototypes, research, advertise and race, and grow a small workshop into a legendary motor brand. '
  + 'Shaded cars and a dark showroom look, like a business sim or tycoon game.';
// TEST=1 builds the test version: saves kept between visits (preview-bridge.js) and the test tools on.
const test = process.env.TEST === '1';
if (test) cpSync(join(root, 'tools', 'artifact', 'preview-bridge.js'), join(out, 'preview-bridge.js'));
let html = readFileSync(join(root, 'index.html'), 'utf8')
  .replace(/(\s*)<script src="playgama-bridge\.js"><\/script>/, test ? '$1<script src="preview-bridge.js"></script>' : '')
  .replace(', viewport-fit=cover', '') // without the Bridge there is no safe area to keep to, so stay out of notches
  .replace(/(<title>[^<]*<\/title>)/, `$1\n  <meta name="claude:search" content="${search}">\n  ${fonts}`);
writeFileSync(join(out, 'index.html'), html);

const files = [];
const walk = (rel) => {
  const abs = join(out, rel);
  if (statSync(abs).isDirectory()) readdirSync(abs).sort().forEach((f) => walk(rel ? `${rel}/${f}` : f));
  else files.push(rel);
};
walk('');
writeFileSync(join(root, 'dist', 'artifact-files.json'), JSON.stringify(files.map((f) => ({ as: f, path: join(out, f) }))));
console.log(`${out}\n${files.length} files`);
