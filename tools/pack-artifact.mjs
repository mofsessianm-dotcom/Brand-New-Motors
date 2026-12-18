// Builds a copy of the game for a claude.ai artifact preview:  node tools/pack-artifact.mjs  ->  dist/artifact/
// The preview leaves out the Playgama Bridge (a third-party file), so the game runs on its own: saving is kept
// in memory only, ads are off, and the device counts as desktop. It is for trying the game, not for Playgama.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const out = join(root, 'dist', 'artifact');
if (existsSync(out)) rmSync(out, { recursive: true });
mkdirSync(out, { recursive: true });
const skip = /(^|\/)(\.gitkeep|\.DS_Store|Thumbs\.db|LICENCES\.md)$/;
for (const dir of ['css', 'js', 'assets']) cpSync(join(root, dir), join(out, dir), { recursive: true, filter: (src) => !skip.test(src) });

const search = 'A car-brand tycoon game. Design a logo and cars, hand-build them in a garage, then run a factory, '
  + 'test prototypes, research, advertise and race, and grow a small workshop into a legendary motor brand. '
  + 'Drawn cars and a dark showroom look, like a business sim or tycoon game.';
let html = readFileSync(join(root, 'index.html'), 'utf8')
  .replace(/\s*<script src="playgama-bridge\.js"><\/script>/, '')
  .replace(', viewport-fit=cover', '') // without the Bridge there is no safe area to keep to, so stay out of notches
  .replace(/(<title>[^<]*<\/title>)/, `$1\n  <meta name="claude:search" content="${search}">`);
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
