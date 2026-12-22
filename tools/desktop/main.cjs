// The desktop app: a window of its own around the game, with nothing from the internet.
// - The game's files are inside the app and served to the window as app://game/...
// - Progress is saved to a real file in the player's own app data folder, and kept when the game is updated.
// - The window opens in full screen the first time and remembers what the player chooses.
'use strict';
const { app, BrowserWindow, Menu, ipcMain, protocol, session } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const GAME_DIR = path.join(__dirname, 'game');
const TITLE = app.getName();
const CLOSE_WAIT_MS = 4000; // if the game never answers "saved", close anyway

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const POLICY = "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'none'";

// ---- Files on the player's computer ----

const saveFile = () => path.join(app.getPath('userData'), 'save.json');
const windowFile = () => path.join(app.getPath('userData'), 'window.json');

function readJson(file) {
  try {
    const value = JSON.parse(fs.readFileSync(file, 'utf8'));
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch { return null; }
}

// Writes beside the file and then swaps it in, so a power cut never leaves half a save.
// The save before it is kept as a spare.
function writeJson(file, value, keepSpare) {
  const fresh = `${file}.new`;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const fd = fs.openSync(fresh, 'w');
  try { fs.writeFileSync(fd, JSON.stringify(value)); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  if (keepSpare && readJson(file)) fs.copyFileSync(file, `${file}.bak`);
  fs.renameSync(fresh, file);
}

let saved = null;
const loadSave = () => { saved ??= readJson(saveFile()) || readJson(`${saveFile()}.bak`) || {}; return saved; };

// ---- The window ----

let win = null;
let mayClose = false;

function rememberWindow() {
  if (!win) return;
  try { writeJson(windowFile(), { fullScreen: win.isFullScreen(), maximised: win.isMaximized(), bounds: win.getNormalBounds() }, false); } catch { /* not worth stopping for */ }
}

function createWindow() {
  const last = readJson(windowFile()) || { fullScreen: true, maximised: true };
  const size = last.bounds && last.bounds.width >= 640 && last.bounds.height >= 400 ? { width: last.bounds.width, height: last.bounds.height } : { width: 1280, height: 800 };
  win = new BrowserWindow({
    ...size, center: true, minWidth: 640, minHeight: 400, show: false,
    title: TITLE, backgroundColor: '#0c0d0f', autoHideMenuBar: true, fullscreen: last.fullScreen !== false,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false, devTools: !app.isPackaged },
  });
  if (last.maximised && last.fullScreen === false) win.maximize();
  win.once('ready-to-show', () => win.show());
  setTimeout(() => { if (win && !win.isVisible()) win.show(); }, 5000); // a slow graphics driver must not leave it hidden

  // The game never leaves its own pages and never opens others.
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());

  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown' || input.isAutoRepeat) return;
    if (input.key === 'F11' || (input.alt && input.key === 'Enter')) { e.preventDefault(); win.setFullScreen(!win.isFullScreen()); }
  });
  const tellFullScreen = () => { if (win && !win.isDestroyed()) win.webContents.send('window:fullscreen', win.isFullScreen()); };
  win.on('enter-full-screen', tellFullScreen);
  win.on('leave-full-screen', tellFullScreen);

  // Closing in any way (Quit, the X, Alt+F4) saves first.
  win.on('close', (e) => {
    if (mayClose) return;
    e.preventDefault();
    rememberWindow();
    win.webContents.send('app:closing');
    setTimeout(finishClosing, CLOSE_WAIT_MS);
  });
  win.webContents.on('render-process-gone', finishClosing);
  win.on('closed', () => { win = null; });
  win.loadURL('app://game/index.html');
}

function finishClosing() {
  if (mayClose) return;
  mayClose = true;
  app.quit();
}

// ---- What the game may ask for (tools/desktop/preload.cjs) ----

ipcMain.on('save:load', (e) => { e.returnValue = loadSave(); });
ipcMain.handle('save:write', (e, texts) => {
  if (!texts || typeof texts !== 'object') return false;
  const next = { ...loadSave() };
  for (const [key, text] of Object.entries(texts)) if (/^bnm_[a-z]+$/.test(key) && typeof text === 'string') next[key] = text;
  try { writeJson(saveFile(), next, true); saved = next; return true; } catch { return false; }
});
ipcMain.on('window:is-fullscreen', (e) => { e.returnValue = Boolean(win && win.isFullScreen()); });
ipcMain.on('window:set-fullscreen', (e, on) => { if (win) win.setFullScreen(on === true); });
ipcMain.on('app:quit', () => { if (win) win.close(); });
ipcMain.on('app:saved', finishClosing);

// ---- Start ----

// No internet at all: no address can be looked up, so not even the engine's own extras (a spelling
// dictionary, for one) are fetched.
app.commandLine.appendSwitch('host-resolver-rules', 'MAP * ~NOTFOUND');
app.commandLine.appendSwitch('no-proxy-server');
app.commandLine.appendSwitch('disable-background-networking');

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

if (!app.requestSingleInstanceLock()) {
  app.quit(); // already open: the other window comes to the front instead
} else {
  app.setAppUserModelId('com.redlinedynasty.game');
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(() => {
    // A Mac needs a menu for Command+Q and for copy and paste in the name boxes. Windows needs none.
    Menu.setApplicationMenu(process.platform === 'darwin'
      ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { label: 'Window', submenu: [{ role: 'minimize' }, { role: 'togglefullscreen' }] }])
      : null);
    session.defaultSession.setSpellCheckerEnabled(false);
    session.defaultSession.setPermissionRequestHandler((wc, permission, done) => done(false));
    // Nothing goes out to the internet, whatever the page asks for.
    session.defaultSession.webRequest.onBeforeRequest((details, done) => done({ cancel: !/^(app|data|blob|devtools):/.test(details.url) }));
    protocol.handle('app', async (request) => {
      const rel = decodeURIComponent(new URL(request.url).pathname);
      const file = path.join(GAME_DIR, path.normalize(rel));
      if (!file.startsWith(GAME_DIR + path.sep)) return new Response('Not found', { status: 404 });
      try {
        const body = await fs.promises.readFile(file);
        return new Response(body, { headers: { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'content-security-policy': POLICY } });
      } catch { return new Response('Not found', { status: 404 }); }
    });
    createWindow();
  });
}
