// Builds the game as real installable software, for giving to people directly. Never for Playgama.
//   npm run desktop            -> everything below
//   npm run desktop win        -> dist/desktop/<title> Setup <version>.exe   (Windows 10 and 11, installer)
//   npm run desktop mac        -> dist/desktop/<title> <version> Mac (Apple silicon | Intel).zip
//   npm run desktop stage      -> only gathers the app's files in dist/desktop/app, for trying it out
// Runs on Linux. It needs Playwright's Chromium (for the icons), and Wine for the Windows installer.
// Electron and the packaging tools are fetched when needed; nothing is added to the project.
// The app is not signed by a paid certificate, so Windows and macOS warn the first time (see README.md).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ELECTRON = '45.8.2';
const BUILDER = 'electron-builder@26.18.0';
const PACKAGER = '@electron/packager@20.3.1';
const RCODESIGN = { version: '0.29.0', sha256: 'dbe85cedd8ee4217b64e9a0e4c2aef92ab8bcaaa41f20bde99781ff02e600002' };
const APP_ID = 'com.redlinedynasty.game';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const { GAME_TITLE } = await import('../js/data/strings.js');
const want = process.argv[2] || 'all';
const out = join(root, 'dist', 'desktop');
const appDir = join(out, 'app');
const work = join(out, 'work');
const cache = join(root, 'dist', 'desktop-tools');
const run = (cmd, args, options = {}) => execFileSync(cmd, args, { stdio: 'inherit', ...options });

execFileSync(process.execPath, [join(root, 'tools', 'build-manifest.mjs')], { stdio: 'inherit' });
for (const dir of [appDir, work]) rmSync(dir, { recursive: true, force: true });
for (const dir of [appDir, work, cache]) mkdirSync(dir, { recursive: true });

// ---- The app's files: the same game as the Playgama build, with the stand-in for the Bridge ----
const game = join(appDir, 'game');
const skip = /(^|\/)(\.gitkeep|\.DS_Store|Thumbs\.db)$/;
for (const part of ['css', 'js', 'assets']) cpSync(join(root, part), join(game, part), { recursive: true, filter: (from) => !skip.test(from) });
cpSync(join(root, 'tools', 'standalone', 'local-bridge.js'), join(game, 'local-bridge.js'));
const page = readFileSync(join(root, 'index.html'), 'utf8');
if (!page.includes('src="playgama-bridge.js"')) throw new Error('index.html no longer loads playgama-bridge.js where expected.');
writeFileSync(join(game, 'index.html'), page.replace('src="playgama-bridge.js"', 'src="local-bridge.js"'));
for (const file of ['main.cjs', 'preload.cjs']) cpSync(join(root, 'tools', 'desktop', file), join(appDir, file));
writeFileSync(join(appDir, 'package.json'), JSON.stringify({
  name: 'redline-dynasty', productName: GAME_TITLE, version, description: `${GAME_TITLE}: build a car brand from one garage.`,
  author: GAME_TITLE, main: 'main.cjs', private: true,
}, null, 2));

// ---- Pictures: the icon in every size, and the installer's side picture, photographed by Chromium ----
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const tab = await browser.newPage();
const svg = readFileSync(join(root, 'tools', 'desktop', 'icon.svg'), 'utf8');
const svgUrl = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
// The SVG drawn on a canvas: PNG bytes, or raw pixels for the installer's old BMP format.
async function draw(w, h, paint, raw = false) {
  const result = await tab.evaluate(async ([url, W, H, how, wantRaw]) => {
    const img = new Image(); img.src = url; await img.decode();
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    if (how === 'icon') g.drawImage(img, 0, 0, W, H);
    else {
      const back = g.createLinearGradient(0, 0, 0, H); back.addColorStop(0, '#2c1a1a'); back.addColorStop(0.5, '#17181c'); back.addColorStop(1, '#0b0c0e');
      g.fillStyle = back; g.fillRect(0, 0, W, H);
      const glow = g.createRadialGradient(W / 2, H * 0.4, 4, W / 2, H * 0.4, W); glow.addColorStop(0, 'rgba(224,52,42,0.45)'); glow.addColorStop(1, 'rgba(224,52,42,0)');
      g.fillStyle = glow; g.fillRect(0, 0, W, H);
      const s = W * 0.76; g.drawImage(img, (W - s) / 2, H * 0.24, s, s);
      g.fillStyle = '#e0342a'; g.fillRect(0, H - 6, W, 6);
    }
    if (wantRaw) return [...g.getImageData(0, 0, W, H).data];
    return c.toDataURL('image/png').split(',')[1];
  }, [svgUrl, w, h, paint, raw]);
  return raw ? result : Buffer.from(result, 'base64');
}
const png = {};
for (const size of [16, 24, 32, 48, 64, 128, 256, 512, 1024]) png[size] = await draw(size, size, 'icon');
const sideW = 164; const sideH = 314;
const side = await draw(sideW, sideH, 'side', true);
await browser.close();

// Windows .ico: a small table, then the PNGs.
const icoSizes = [16, 24, 32, 48, 64, 128, 256];
const icoHead = Buffer.alloc(6 + 16 * icoSizes.length);
icoHead.writeUInt16LE(1, 2); icoHead.writeUInt16LE(icoSizes.length, 4);
let at = icoHead.length;
icoSizes.forEach((size, i) => {
  const o = 6 + 16 * i;
  icoHead[o] = size % 256; icoHead[o + 1] = size % 256;
  icoHead.writeUInt16LE(1, o + 4); icoHead.writeUInt16LE(32, o + 6);
  icoHead.writeUInt32LE(png[size].length, o + 8); icoHead.writeUInt32LE(at, o + 12);
  at += png[size].length;
});
writeFileSync(join(work, 'icon.ico'), Buffer.concat([icoHead, ...icoSizes.map((s) => png[s])]));

// Mac .icns: named blocks of PNG.
const blocks = [['icp4', 16], ['icp5', 32], ['icp6', 64], ['ic07', 128], ['ic08', 256], ['ic09', 512], ['ic10', 1024], ['ic11', 32], ['ic12', 64], ['ic13', 256], ['ic14', 512]].map(([type, size]) => {
  const head = Buffer.alloc(8); head.write(type, 0, 'latin1'); head.writeUInt32BE(png[size].length + 8, 4);
  return Buffer.concat([head, png[size]]);
});
const icnsBody = Buffer.concat(blocks);
const icnsHead = Buffer.alloc(8); icnsHead.write('icns', 0, 'latin1'); icnsHead.writeUInt32BE(icnsBody.length + 8, 4);
writeFileSync(join(work, 'icon.icns'), Buffer.concat([icnsHead, icnsBody]));

// The installer's side picture: a 24-bit BMP, bottom row first.
const row = Math.ceil((sideW * 3) / 4) * 4;
const bmp = Buffer.alloc(54 + row * sideH);
bmp.write('BM', 0, 'latin1'); bmp.writeUInt32LE(bmp.length, 2); bmp.writeUInt32LE(54, 10); bmp.writeUInt32LE(40, 14);
bmp.writeInt32LE(sideW, 18); bmp.writeInt32LE(sideH, 22); bmp.writeUInt16LE(1, 26); bmp.writeUInt16LE(24, 28); bmp.writeUInt32LE(row * sideH, 34);
for (let y = 0; y < sideH; y += 1) for (let x = 0; x < sideW; x += 1) {
  const from = (y * sideW + x) * 4; const to = 54 + (sideH - 1 - y) * row + x * 3;
  bmp[to] = side[from + 2]; bmp[to + 1] = side[from + 1]; bmp[to + 2] = side[from];
}
writeFileSync(join(work, 'side.bmp'), bmp);
cpSync(join(root, 'assets', 'LICENCES.md'), join(work, 'Licences.txt'));
if (want === 'stage') { console.log(`${appDir}\nTry it with: npx electron@${ELECTRON} ${appDir}`); process.exit(0); }

// Only the settings the tools need: Wine can crash at start on a long or unusual list of variables.
const keep = /^(PATH|LANG|DISPLAY|XAUTHORITY|(https?|no|all)_proxy|NODE_EXTRA_CA_CERTS|SSL_CERT_FILE|SSL_CERT_DIR)$/i;
const env = {
  ...Object.fromEntries(Object.entries(process.env).filter(([k]) => keep.test(k))),
  HOME: homedir(), USER: process.env.USER || 'player', WINEPREFIX: join(cache, 'wine'), WINEDEBUG: '-all',
  ELECTRON_GET_USE_PROXY: '1', CSC_IDENTITY_AUTO_DISCOVERY: 'false',
};
const made = [];

// ---- Windows: an installer with a choice of folder, shortcuts and an uninstaller ----
if (want === 'all' || want === 'win') {
  const config = join(work, 'builder.json');
  writeFileSync(config, JSON.stringify({
    appId: APP_ID, productName: GAME_TITLE, copyright: GAME_TITLE, electronVersion: ELECTRON,
    directories: { app: appDir, output: join(work, 'win'), buildResources: work },
    asar: true, npmRebuild: false, electronLanguages: ['en-US'], publish: null, compression: 'maximum',
    extraFiles: [{ from: join(work, 'Licences.txt'), to: 'Licences.txt' }],
    electronFuses: { runAsNode: false, enableNodeOptionsEnvironmentVariable: false, enableNodeCliInspectArguments: false, onlyLoadAppFromAsar: true },
    win: { target: [{ target: 'nsis', arch: ['x64'] }], icon: join(work, 'icon.ico') },
    // The uninstaller leaves the player's save where it is, so installing again carries on.
    nsis: {
      oneClick: false, perMachine: false, allowToChangeInstallationDirectory: true, deleteAppDataOnUninstall: false,
      createDesktopShortcut: true, createStartMenuShortcut: true, shortcutName: GAME_TITLE, runAfterFinish: true,
      installerIcon: join(work, 'icon.ico'), uninstallerIcon: join(work, 'icon.ico'),
      installerSidebar: join(work, 'side.bmp'), uninstallerSidebar: join(work, 'side.bmp'),
      include: join(root, 'tools', 'desktop', 'installer.nsh'),
      artifactName: `${GAME_TITLE} Setup ${version}.\${ext}`,
    },
  }, null, 2));
  const screen = process.env.DISPLAY ? [] : ['xvfb-run', '-a']; // Wine needs a screen, even a pretend one
  const [first, ...rest] = [...screen, 'npx', '--yes', BUILDER, '--win', '--x64', '--projectDir', appDir, '--config', config];
  run(first, rest, { env });
  for (const f of readdirSync(out)) if (f.endsWith('.exe')) rmSync(join(out, f)); // an older version
  const setup = readdirSync(join(work, 'win')).find((f) => f.endsWith('.exe'));
  renameSync(join(work, 'win', setup), join(out, setup));
  made.push(join(out, setup));
}

// ---- Mac: the app itself, zipped. Dragging it to Applications installs it. ----
if (want === 'all' || want === 'mac') {
  // Apple silicon refuses to open an app with no signature at all, so it gets a local ("ad-hoc") one.
  const name = `apple-codesign-${RCODESIGN.version}-x86_64-unknown-linux-musl`;
  const signer = join(cache, name, 'rcodesign');
  if (!existsSync(signer)) {
    const file = join(cache, `${name}.tar.gz`);
    run('curl', ['-sSfL', '-o', file, `https://github.com/indygreg/apple-platform-rs/releases/download/apple-codesign%2F${RCODESIGN.version}/${name}.tar.gz`]);
    const sum = createHash('sha256').update(readFileSync(file)).digest('hex');
    if (sum !== RCODESIGN.sha256) throw new Error(`The Mac signing tool is not the expected file (${sum}).`);
    run('tar', ['-xzf', file, '-C', cache]);
  }
  for (const f of readdirSync(out)) if (f.endsWith('.zip')) rmSync(join(out, f));
  for (const [arch, label] of [['arm64', 'Apple silicon'], ['x64', 'Intel']]) {
    run('npx', ['--yes', PACKAGER, appDir, GAME_TITLE, '--platform=darwin', `--arch=${arch}`, `--electron-version=${ELECTRON}`, `--out=${join(work, 'mac')}`, '--asar', '--overwrite',
      `--app-bundle-id=${APP_ID}`, `--app-version=${version}`, `--build-version=${version}`, `--icon=${join(work, 'icon.icns')}`, '--app-category-type=public.app-category.simulation-games', '--prune=false', '--quiet'], { env });
    const folder = join(work, 'mac', `${GAME_TITLE}-darwin-${arch}`);
    const bundle = join(folder, `${GAME_TITLE}.app`);
    const resources = join(bundle, 'Contents', 'Resources');
    for (const f of readdirSync(resources)) if (f.endsWith('.lproj') && f !== 'en.lproj') rmSync(join(resources, f), { recursive: true });
    for (const f of readdirSync(folder)) if (/^LICENSE/.test(f)) cpSync(join(folder, f), join(resources, f));
    cpSync(join(work, 'Licences.txt'), join(resources, 'Licences.txt'));
    run(signer, ['sign', bundle], { stdio: ['ignore', 'ignore', 'inherit'] });
    const zip = join(out, `${GAME_TITLE} ${version} Mac (${label}).zip`);
    run('zip', ['-q', '-9', '-r', '-y', zip, basename(bundle)], { cwd: folder });
    made.push(zip);
  }
}

for (const file of made) console.log(`${file}  ${(statSync(file).size / 1048576).toFixed(1)} MB  sha256 ${createHash('sha256').update(readFileSync(file)).digest('hex')}`);
