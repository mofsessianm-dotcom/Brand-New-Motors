// Lists the art, audio and font files that have been supplied, so the game knows which slots have files.
// Run after adding or removing anything under assets/:  npm run assets
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const list = (dir) => (existsSync(join(root, dir)) ? readdirSync(join(root, dir)) : []);
const okName = /^[a-z0-9_.-]+$/;
const problems = [];

const art = {};
const artRank = ['svg', 'webp', 'png'];
for (const group of ['icons', 'ui', 'scenes', 'characters']) {
  art[group] = {};
  for (const f of list(`assets/art/${group}`).sort()) {
    const m = f.match(/^(.+)\.(svg|webp|png)$/);
    if (!m) continue;
    if (!okName.test(f)) { problems.push(`assets/art/${group}/${f}`); continue; }
    const had = art[group][m[1]];
    if (!had || artRank.indexOf(m[2]) < artRank.indexOf(had)) art[group][m[1]] = m[2];
  }
}

const audio = {};
for (const dir of ['music', 'sfx', 'engine']) {
  audio[dir] = {};
  for (const f of list(`assets/audio/${dir}`).sort()) {
    const m = f.match(/^(.+)\.(mp3|ogg)$/);
    if (!m) continue;
    if (!okName.test(f)) { problems.push(`assets/audio/${dir}/${f}`); continue; }
    (audio[dir][m[1]] ||= []).push(m[2]);
  }
}

const fonts = list('assets/fonts').filter((f) => f.endsWith('.woff2') && okName.test(f)).map((f) => f.slice(0, -6)).sort();

const out = `// Written by tools/build-manifest.mjs. Do not edit by hand: run "npm run assets".
export const ASSET_MANIFEST = ${JSON.stringify({ art, audio, fonts }, null, 2)};
`;
writeFileSync(join(root, 'js/data/asset-manifest.js'), out);

const count = (o) => Object.values(o).reduce((n, g) => n + Object.keys(g).length, 0);
console.log(`Asset manifest written: ${count(art)} art files, ${count(audio)} sounds, ${fonts.length} fonts.`);
if (problems.length) {
  console.log('Skipped, because names may only use lowercase letters, digits, - _ and . :');
  problems.forEach((p) => console.log('  ' + p));
}
