// Saving, through the platform module only. A few versioned keys, one read at startup,
// writes at meaningful moments, all changed keys in one call.
import { BALANCE as B } from '../data/balance.js';
import * as platform from '../platform/platform.js';
import { SAVE_KEYS, readGame, readSettings, writeGame, writeSettings } from './save-format.js';

const dirty = { game: false, settings: false, snapshot: false };
let sources = null;      // { getGame, getSettings }
let snapshotText = null; // the yearly snapshot, already wrapped
let writing = false;
let again = false;
let lastWriteAt = 0;
const log = [];          // recent writes, for the debug tools

// One read for everything. Unreadable or missing data comes back as null (a new player).
export async function loadAll() {
  const [game, settings, snapshot] = await platform.storageGet([SAVE_KEYS.game, SAVE_KEYS.settings, SAVE_KEYS.snapshot]);
  const snapshotState = readGame(snapshot);
  snapshotText = snapshotState ? writeGame(snapshotState) : null;
  return { game: readGame(game), settings: readSettings(settings), snapshot: snapshotState };
}

export function attach(getGame, getSettings) {
  sources = { getGame, getSettings };
  platform.setBeforeAd(() => flush('before_ad'));
}

export function markDirty(key) {
  dirty[key] = true;
}

// Keeps a copy of the game as it stands, for the "reload last year" rescue.
export function takeSnapshot() {
  snapshotText = writeGame(sources.getGame());
  dirty.snapshot = true;
}

export function getSnapshot() {
  return snapshotText ? readGame(snapshotText) : null;
}

export function replaceSnapshot(state) {
  snapshotText = state ? writeGame(state) : null;
  dirty.snapshot = !!state;
}

// Writes every changed key in one call. Calls made while a write is running are merged into one more.
export async function flush(reason) {
  if (!sources) return;
  if (writing) { again = true; return; }
  const keys = [];
  const values = [];
  if (dirty.game) { keys.push(SAVE_KEYS.game); values.push(writeGame(sources.getGame())); }
  if (dirty.settings) { keys.push(SAVE_KEYS.settings); values.push(writeSettings(sources.getSettings())); }
  if (dirty.snapshot && snapshotText) { keys.push(SAVE_KEYS.snapshot); values.push(snapshotText); }
  if (!keys.length) return;
  const was = { ...dirty };
  dirty.game = false; dirty.settings = false; dirty.snapshot = false;
  writing = true;
  const ok = await platform.storageSet(keys, values);
  writing = false;
  lastWriteAt = performance.now();
  if (!ok) { dirty.game ||= was.game; dirty.settings ||= was.settings; dirty.snapshot ||= was.snapshot; }
  log.push({ reason, keys: keys.length, bytes: values.reduce((n, v) => n + v.length, 0), ok });
  if (log.length > 40) log.shift();
  if (again) { again = false; await flush('merged'); }
}

// A meaningful moment: the game changed in a way worth keeping right now.
export function saveGame(reason) {
  dirty.game = true;
  return flush(reason);
}

export function saveSettings() {
  dirty.settings = true;
  return flush('settings');
}

// Called by the clock while time is running. Saves at most once a minute, and only if something changed.
export function backgroundSave(now) {
  if (dirty.game && now - lastWriteAt >= B.saveBackgroundMs) flush('background');
}

export function exportText() {
  return JSON.stringify({
    game: writeGame(sources.getGame()),
    settings: writeSettings(sources.getSettings()),
    snapshot: snapshotText,
  });
}

// Returns { game, settings, snapshot } or null if the text is not a usable save.
export function parseImport(text) {
  let o;
  try { o = JSON.parse(String(text).trim()); } catch { return null; }
  if (!o || typeof o !== 'object') return null;
  const game = readGame(o.game);
  if (!game) return null;
  return { game, settings: readSettings(o.settings), snapshot: readGame(o.snapshot) };
}

export const getSaveLog = () => log.slice();
