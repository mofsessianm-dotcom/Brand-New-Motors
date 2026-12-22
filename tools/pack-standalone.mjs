// Builds the whole game as ONE file that plays by double-clicking it, offline, with nothing to install:
//   npm run standalone     ->  dist/standalone/<game title>.html
// It is for giving the game to someone directly, never for Playgama. Differences from the Playgama build:
// no Bridge and no ads, and the save lives in the player's own browser (tools/standalone/local-bridge.js).
// The code is joined into one script by esbuild, fetched on demand with npx; nothing is added to the project.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const { GAME_TITLE } = await import('../js/data/strings.js');
execFileSync(process.execPath, [join(root, 'tools', 'build-manifest.mjs')], { stdio: 'inherit' });
const out = join(root, 'dist', 'standalone');
const src = join(out, 'src');
if (existsSync(out)) rmSync(out, { recursive: true });
mkdirSync(out, { recursive: true });
cpSync(join(root, 'js'), src, { recursive: true });

// Changes one exact piece of the copied code, and stops the build if it is not there any more.
function change(file, from, to) {
  const path = join(src, file);
  const text = readFileSync(path, 'utf8');
  if (!text.includes(from)) throw new Error(`${file} no longer contains: ${from}`);
  writeFileSync(path, text.replace(from, () => to));
}
change('main.js', "loadStyles('css/game.css')", 'Promise.resolve()'); // the styles are in the page already

// Fonts go in as styles, and every sound as MP3, the one format every browser plays.
const manifestPath = join(src, 'data', 'asset-manifest.js');
const { ASSET_MANIFEST: M } = await import(`file://${manifestPath}`);
const art = Object.values(M.art).reduce((n, group) => n + Object.keys(group).length, 0);
if (art) throw new Error('Supplied art files are not packed into the standalone file yet: add them here first.');
const base64 = (rel) => readFileSync(join(root, rel)).toString('base64');
const sounds = [];
for (const dir of ['sfx', 'engine', 'music', ...Object.keys(M.audio)].filter((d, i, all) => all.indexOf(d) === i && M.audio[d])) {
  for (const [name, kinds] of Object.entries(M.audio[dir])) {
    if (!kinds.includes('mp3')) throw new Error(`${dir}/${name} has no MP3`);
    M.audio[dir][name] = ['mp3'];
    sounds.push(`assets/audio/${dir}/${name}.mp3`);
  }
}
const fontCss = M.fonts.map((name) => `@font-face { font-family: "bnm-${name}"; src: url(data:font/woff2;base64,${base64(`assets/fonts/${name}.woff2`)}) format("woff2"); font-weight: 100 900; }`).join('\n')
  + `\nhtml:root { ${M.fonts.map((name) => `--font-${name}: "bnm-${name}", var(--font-system);`).join(' ')} }`;
writeFileSync(manifestPath, `export const ASSET_MANIFEST = ${JSON.stringify({ ...M, fonts: [] })};\n`);

const bundle = join(out, 'game.js');
execFileSync('npx', ['--yes', 'esbuild@0.28.2', join(src, 'boot.js'), '--bundle', '--minify', '--format=iife', '--target=es2020', '--log-level=warning', `--outfile=${bundle}`], { cwd: out, stdio: 'inherit' });

const css = readFileSync(join(root, 'css', 'game.css'), 'utf8');
if (/url\(\s*["']?(?!["']?(data:|#))/.test(css)) throw new Error('css/game.css loads a file: pack it here first.');
const icon = "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath d='M16 2 29 7v9c0 8-6 12-13 14C9 28 3 24 3 16V7Z' fill='%23d8342a'/%3E%3Cpath d='M18 7 10 18h5l-1 8 8-11h-5Z' fill='%23fff'/%3E%3C/svg%3E";
const page = readFileSync(join(root, 'index.html'), 'utf8')
  .replace(/\s*<script src="playgama-bridge\.js"><\/script>/, '')
  .replace(', viewport-fit=cover', '')
  .replace(/\s*<script type="module" src="js\/boot\.js"><\/script>/, '')
  .replace('</title>', () => `</title>\n  <link rel="icon" href="data:image/svg+xml,${icon}">`)
  .replace('</head>', () => `<style>\n${fontCss}\n${css}\n</style>\n</head>`)
  .replace('</body>', () => [
    `<!--\n${GAME_TITLE} ${version}, standalone copy.\nLicences of the fonts, music and sounds in this file:\n\n${readFileSync(join(root, 'assets', 'LICENCES.md'), 'utf8').replace(/--+>?/g, '-')}\n-->`,
    ...sounds.map((path) => `<script type="text/plain" data-file="${path}">${base64(path)}</script>`),
    `<script>${readFileSync(join(root, 'tools', 'standalone', 'local-bridge.js'), 'utf8')}</script>`,
    `<script>${readFileSync(bundle, 'utf8')}</script>`,
    '</body>'].join('\n'));
if (/<script[^>]+src=|<link[^>]+href="(?!data:)/.test(page)) throw new Error('The page still loads something from outside itself.');
const file = join(out, `${GAME_TITLE}.html`);
writeFileSync(file, page);
rmSync(src, { recursive: true }); rmSync(bundle);
console.log(`${file}\n${sounds.length} sounds, ${(Buffer.byteLength(page) / 1048576).toFixed(1)} MB. ${readdirSync(out).length} file.`);
