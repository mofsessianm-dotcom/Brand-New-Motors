// Refreshes playgama-bridge.js (the Playgama Bridge SDK shipped beside index.html)
// to the latest stable version published on npm. Run before every upload: npm run bridge
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const versionFile = join(root, 'tools', 'bridge-version.txt');
const before = existsSync(versionFile) ? readFileSync(versionFile, 'utf8').trim() : 'none';
const work = mkdtempSync(join(tmpdir(), 'bridge-'));
const shell = process.platform === 'win32';

try {
  execFileSync('npm', ['pack', '@playgama/bridge@latest', '--silent'], { cwd: work, shell, stdio: ['ignore', 'pipe', 'inherit'] });
  const tgz = readdirSync(work).find((f) => f.endsWith('.tgz'));
  if (!tgz) throw new Error('npm did not download the Bridge package');
  execFileSync('tar', ['-xzf', tgz], { cwd: work });
  const pkg = JSON.parse(readFileSync(join(work, 'package', 'package.json'), 'utf8'));
  copyFileSync(join(work, 'package', 'dist', 'playgama-bridge.js'), join(root, 'playgama-bridge.js'));
  copyFileSync(join(work, 'package', 'LICENSE'), join(root, 'tools', 'bridge-licence.txt'));
  writeFileSync(versionFile, pkg.version + '\n');
  console.log(before === pkg.version
    ? `Playgama Bridge is already the latest stable version (${pkg.version}).`
    : `Playgama Bridge updated: ${before} -> ${pkg.version}. Run the tests and try the game before uploading.`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
