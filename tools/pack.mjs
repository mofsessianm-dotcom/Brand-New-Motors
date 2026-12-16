// Builds the archive for Playgama: only the files the game needs, with index.html at the root.
//   npm run pack     ->  dist/brand-new-motors-<version>.zip
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const { name, version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
execFileSync(process.execPath, [join(root, 'tools', 'build-manifest.mjs')], { stdio: 'inherit' });

const include = ['index.html', 'playgama-bridge.js', 'playgama-bridge-config.json', 'css', 'js', 'assets'];
const skip = /(^|\/)(\.gitkeep|\.DS_Store|Thumbs\.db|LICENCES\.md)$/;
const okName = /^[A-Za-z0-9_.\-/]+$/;
const files = [];
const walk = (rel) => {
  const abs = join(root, rel);
  if (statSync(abs).isDirectory()) readdirSync(abs).sort().forEach((f) => walk(`${rel}/${f}`));
  else if (!skip.test(rel)) files.push(rel);
};
include.forEach(walk);
const bad = files.filter((f) => !okName.test(f));
if (bad.length) { console.error('These file names are not allowed in the archive:\n  ' + bad.join('\n  ')); process.exit(1); }

mkdirSync(join(root, 'dist'), { recursive: true });
const out = join(root, 'dist', `${name}-${version}.zip`);
if (existsSync(out)) rmSync(out);
execFileSync('zip', ['-q', '-9', out, ...files], { cwd: root, stdio: 'inherit' });
const bytes = statSync(out).size;
const total = files.reduce((n, f) => n + statSync(join(root, f)).size, 0);
console.log(`${out}\n${files.length} files, ${(total / 1024).toFixed(0)} KB unpacked, ${(bytes / 1024).toFixed(0)} KB zipped (${bytes} bytes).`);
