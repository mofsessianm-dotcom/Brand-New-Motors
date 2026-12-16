// Drives the real game in a headless browser and checks the foundation behaves:
// startup order, ticking at each speed, saving and reloading, settings, pausing, and the
// audio and art slots. Needs the game served locally (npm start) and Playwright installed.
//   node tools/browser-check.mjs [baseUrl]
import { createRequire } from 'node:module';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const base = process.argv[2] || 'http://localhost:8080/';
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`); };
const manifest = () => execFileSync(process.execPath, [join(root, 'tools/build-manifest.mjs')]);

// A short test sound, written only for this check and deleted afterwards. It is never part of the game.
function testWav() {
  const rate = 8000; const n = 1600; const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i += 1) buf.writeInt16LE(i % 40 < 20 ? 3000 : -3000, 44 + i * 2);
  return buf;
}
const temp = [
  ['assets/audio/sfx/ui_tap.mp3', testWav()],
  ['assets/art/icons/settings.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect id="suppliedIcon" x="4" y="4" width="16" height="16" fill="#ff00ff"/></svg>'],
  ['assets/art/ui/panel.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect x="2" y="2" width="92" height="92" rx="22" fill="#223" stroke="#ff00ff" stroke-width="4"/></svg>'],
];

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
let page = await ctx.newPage();
const errors = [];
const order = [];
const watch = (p) => {
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  p.on('request', (r) => order.push(new URL(r.url()).pathname));
};
const ready = async (p) => {
  await p.waitForFunction(() => window.BNM && window.BNM.metrics().timeToPlayableMs !== null);
  await p.waitForFunction(() => !document.getElementById('loading-overlay'), null, { timeout: 10000 }).catch(() => {});
};
watch(page);

try {
  await page.goto(base);
  await ready(page);
  const m = await page.evaluate(() => BNM.metrics());
  const bridgeAt = order.indexOf('/playgama-bridge.js');
  const mainAt = order.indexOf('/js/main.js');
  const cssAt = order.indexOf('/css/game.css');
  check('the Bridge loads before any game file', bridgeAt === 1 && mainAt > order.indexOf('/playgama-bridge-config.json') && cssAt > mainAt, `request order: bridge ${bridgeAt}, config ${order.indexOf('/playgama-bridge-config.json')}, main ${mainAt}, css ${cssAt}`);
  check('one storage read at startup, no writes', m.storage.storageReads === 1 && m.storage.storageWrites === 0);
  check('first playable frame', m.timeToPlayableMs < 5000, `${m.timeToPlayableMs} ms, ${m.initialRequests} requests, ${m.initialDownloadBytes} bytes`);
  check('a new game is valid', (await page.evaluate(() => BNM.valid())).length === 0);
  check('the title is shown', (await page.title()) === 'Brand New Motors');

  // Ticking at each speed
  const weeksIn = async (ms) => { const a = await page.evaluate(() => BNM.state().week); await page.waitForTimeout(ms); return (await page.evaluate(() => BNM.state().week)) - a; };
  await page.evaluate(() => { BNM.newGame(7); BNM.clearToasts(); });
  let w = await weeksIn(10600); check('1x: one week every 5 seconds', w === 2, `${w} weeks in 10.6 s`);
  await page.evaluate(() => BNM.setSpeed(2)); w = await weeksIn(5300); check('2x: one week every 2.5 seconds', w === 2, `${w} weeks in 5.3 s`);
  check('4x is refused at Level 1', (await page.evaluate(() => BNM.setSpeed(4))) === 2);
  await page.evaluate(() => { BNM.setLevel(2); BNM.setSpeed(4); }); w = await weeksIn(5300); check('4x at Level 2: one week every 1.25 seconds', w === 4, `${w} weeks in 5.3 s`);
  check('4x button appears at Level 2', await page.evaluate(() => [...document.querySelectorAll('.tb-speed .seg')].filter((b) => !b.hidden).length === 4));

  // Pausing
  await page.evaluate(() => BNM.pause(true)); w = await weeksIn(1800); check('the pause button stops time', w === 0);
  await page.evaluate(() => { BNM.pause(false); BNM.openSettings(); }); w = await weeksIn(1800);
  check('an open dialog stops time', w === 0 && (await page.evaluate(() => BNM.metrics().pauseReasons.length)) === 1);
  check('every dialog has a close button', await page.evaluate(() => !!document.querySelector('.dialog .dialog-close')));
  await page.click('.dialog .dialog-close');
  await page.evaluate(() => BNM.goto('design')); w = await weeksIn(1800); check('an editor screen stops time', w === 0);
  await page.evaluate(() => BNM.goto('parts')); w = await weeksIn(1800); check('an ordinary screen lets time run', w >= 1);
  await page.evaluate(() => { BNM.goto('hub'); Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  const hidden = await page.evaluate(() => BNM.metrics());
  check('a hidden page stops time and sound, and saves', hidden.pauseReasons.includes('hidden') && hidden.audio.silenceReasons.includes('hidden') && hidden.saves.some((s) => s.reason === 'hidden'));
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  check('coming back resumes', (await page.evaluate(() => BNM.metrics().pauseReasons.length)) === 0);

  // Goals, year end, saving
  await page.evaluate(() => { BNM.setLevel(1); BNM.addCash(20000); });
  check('a goal ticks off from state', await page.evaluate(() => 'factory_deposit' in BNM.state().goalsDone && BNM.state().news.some((n) => n.key === 'goal_done')));
  const before = await page.evaluate(() => BNM.metrics().storage.storageWrites);
  await page.evaluate(() => BNM.skipWeeks(480));
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => BNM.metrics());
  check('skipping 10 years writes only a few times', after.storage.storageWrites - before <= 3, `${after.storage.storageWrites - before} writes for 480 weeks`);
  check('a yearly snapshot is kept', after.saves.some((s) => s.keys >= 2));
  check('the save is far inside the 200 KB budget', after.saveBytes < 200000, `${after.saveBytes} bytes`);

  // Settings and reload
  await page.evaluate(() => { BNM.setSetting('units', 'imperial'); BNM.setSetting('textSize', 'large'); BNM.setSetting('sound', 35); BNM.setSetting('muted', true); BNM.setSpeed(2); BNM.pause(true); });
  await page.evaluate(() => BNM.saveNow());
  const kept = await page.evaluate(() => JSON.stringify([BNM.state(), BNM.settings()]));
  const exported = await page.evaluate(() => BNM.exportSave());
  await page.close();
  order.length = 0;
  page = await ctx.newPage(); watch(page);
  await page.goto(base); await ready(page);
  check('a reload brings back the game and settings exactly', (await page.evaluate(() => JSON.stringify([BNM.state(), BNM.settings()]))) === kept);
  check('a reload reads storage once', (await page.evaluate(() => BNM.metrics().storage.storageReads)) === 1);
  check('muted stays muted after a reload', await page.evaluate(() => BNM.metrics().audio.silenceReasons.includes('player') && document.querySelector('.tb-mute').classList.contains('is-off')));
  check('large text is applied after a reload', await page.evaluate(() => document.getElementById('app').dataset.text === 'large'));

  // New game with confirmation, import, bad import
  await page.evaluate(() => BNM.openSettings());
  await page.click('.dialog .btn-danger');
  check('new game asks first', (await page.evaluate(() => BNM.metrics().dialogsOpen)) === 2);
  await page.click('.dialog-actions .btn-primary');
  check('new game starts over', await page.evaluate(() => BNM.state().week === 0 && BNM.metrics().dialogsOpen === 0 && BNM.settings().units === 'imperial'));
  check('bad save text is refused', (await page.evaluate(() => [BNM.importSave('hello'), BNM.importSave('{"game":"x"}'), BNM.valid().length]))[2] === 0);
  check('an exported save imports', await page.evaluate((text) => BNM.importSave(text) && BNM.state().week > 400, exported));

  // Ads: the game carries on whatever the Bridge does
  const ad = await page.evaluate(async () => { const shown = await BNM.adBreak('year_end'); return { shown, m: BNM.metrics() }; });
  check('an ad break returns and the game carries on', typeof ad.shown === 'boolean' && !ad.m.pauseReasons.includes('ad'), `ad shown: ${ad.shown}, requests ${ad.m.storage.adRequests}`);

  // Keyboard, and never Escape
  await page.evaluate(() => { BNM.setSetting('muted', false); BNM.pause(false); BNM.openSettings(); });
  await page.keyboard.press('Escape');
  check('Escape does nothing', (await page.evaluate(() => BNM.metrics().dialogsOpen)) === 1);
  await page.evaluate(() => BNM.closeDialogs());
  await page.locator('.hub-scene').click();
  await page.keyboard.press('KeyP');
  check('P pauses on desktop', await page.evaluate(() => BNM.state().paused));
  check('a silent slot stays silent with no error', await page.evaluate(() => { const a = BNM.playSound('goal_done'); return a.unlocked && a.loaded.length === 0 && a.skippedNoFile > 0; }));

  // Slots: drop files in, rebuild the manifest, reload. No code changes.
  for (const [p, data] of temp) { mkdirSync(join(root, p, '..'), { recursive: true }); writeFileSync(join(root, p), data); }
  manifest();
  await page.reload(); await ready(page);
  await page.evaluate(() => BNM.setSetting('muted', false));
  await page.locator('.tile').first().click();
  await page.waitForTimeout(500);
  await page.evaluate(() => BNM.goto('hub'));
  await page.locator('.tile').first().click();
  await page.waitForTimeout(300);
  await page.evaluate(() => BNM.goto('hub'));
  const slots = await page.evaluate(() => ({ a: BNM.metrics().audio, icon: !!document.querySelector('.topbar #suppliedIcon'), frame: document.getElementById('app').style.getPropertyValue('--art-panel'), panel: document.getElementById('app').classList.contains('art-panel'), border: getComputedStyle(document.querySelector('.hub-side')).borderImageSource.slice(0, 24) }));
  check('a dropped-in sound file loads and plays', slots.a.loaded.includes('ui_tap') && slots.a.played > 0, `played ${slots.a.played}, context ${slots.a.contextState}`);
  check('a dropped-in icon replaces the drawn one', slots.icon);
  check('a dropped-in frame replaces the drawn panel, in the brand colour', slots.panel && slots.border.startsWith('url("data:image/svg') && !/ff00ff/i.test(slots.frame));
} finally {
  for (const [p] of temp) rmSync(join(root, p), { force: true });
  manifest();
  check('no errors in the browser console', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
}
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed} of ${results.length} checks passed.`);
process.exitCode = failed ? 1 : 0;
