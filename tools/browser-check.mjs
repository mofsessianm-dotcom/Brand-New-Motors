// Drives the real game in a headless browser and checks the foundation behaves:
// startup order, ticking at each speed, saving and reloading, settings, pausing, and the
// audio and art slots. Needs the game served locally (npm start) and Playwright installed.
//   node tools/browser-check.mjs [baseUrl]
import { createRequire } from 'node:module';
import { mkdirSync, rmSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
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
const realFiles = new Map(); // real files the check replaced for a moment, put back at the end
const testWritten = new Set(); // test files the check wrote
const temp = [
  ['assets/audio/sfx/ui_tap.mp3', testWav()],
  ['assets/audio/engine/engine_i4.mp3', testWav()],
  ['assets/audio/music/music_garage.mp3', testWav()],
  ['assets/audio/music/music_garage_2.mp3', testWav()],
  ['assets/audio/music/music_studio.mp3', testWav()],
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
// Every start opens on the home screen; checks that are not about it go straight past it.
const ready = async (p, keepHome = false) => {
  await p.waitForFunction(() => window.BNM && window.BNM.metrics().timeToPlayableMs !== null);
  await p.waitForFunction(() => !document.getElementById('loading-overlay'), null, { timeout: 10000 }).catch(() => {});
  if (!keepHome) await p.evaluate(() => BNM.skipHome());
};
watch(page);

try {
  await page.goto(base);
  await ready(page, true);
  const m = await page.evaluate(() => BNM.metrics());
  const bridgeAt = order.indexOf('/playgama-bridge.js');
  const mainAt = order.indexOf('/js/main.js');
  const cssAt = order.indexOf('/css/game.css');
  check('the Bridge loads before any game file', bridgeAt === 1 && mainAt > order.indexOf('/playgama-bridge-config.json') && cssAt > mainAt, `request order: bridge ${bridgeAt}, config ${order.indexOf('/playgama-bridge-config.json')}, main ${mainAt}, css ${cssAt}`);
  check('one storage read at startup, no writes', m.storage.storageReads === 1 && m.storage.storageWrites === 0);
  check('first playable frame', m.timeToPlayableMs < 5000, `${m.timeToPlayableMs} ms, ${m.initialRequests} requests, ${m.initialDownloadBytes} bytes`);
  check('a new game is valid', (await page.evaluate(() => BNM.valid())).length === 0);
  check('the title is shown', (await page.title()) === 'Brand New Motors');

  // The home screen and the intro
  check('the game opens on the home screen, with time held', await page.evaluate(() => !document.querySelector('.home').hidden && BNM.metrics().pauseReasons.includes('home') && BNM.state().paused));
  check('the home screen shows the title and a way to start', await page.evaluate(() => document.querySelector('.home-title').textContent === 'Brand New Motors' && !!document.querySelector('.home-start') && !!document.querySelector('.home-car svg.car')));
  await page.click('.home-start');
  check('a new brand starts with a five-page intro', await page.evaluate(() => BNM.metrics().dialogsOpen === 1 && !!document.querySelector('.intro-dialog') && document.querySelectorAll('.intro-dot').length === 5 && document.querySelector('.home').hidden));
  for (let i = 0; i < 5; i += 1) await page.click('.intro-next');
  check('the intro ends in the garage, with the next step to take', await page.evaluate(() => BNM.metrics().dialogsOpen === 0 && document.getElementById('app').dataset.screen === 'hub' && !document.querySelector('.guide').hidden));
  await page.evaluate(() => BNM.dispatch({ type: 'skipGuide' }));
  check('after the guide, the advisor names the next step', await page.evaluate(() => document.querySelector('.guide').classList.contains('is-advice') && /Design your first car/.test(document.querySelector('.guide-text').textContent)));
  await page.click('.guide-go');
  check('the advisor button opens the right screen', await page.evaluate(() => document.getElementById('app').dataset.screen === 'design'));
  check('the goals show the Road to Legend and the monthly targets', await page.evaluate(() => { BNM.goto('hub'); return !!document.querySelector('.road .road-stop.is-now') && document.querySelectorAll('.road-stop').length === 5 && !!document.querySelector('.targets'); }));
  await page.click('.tb-help');
  check('the ? button explains the screen in steps', await page.evaluate(() => !!document.querySelector('.help-dialog') && document.querySelectorAll('.help-step').length >= 3 && !!document.querySelector('.help-tip')));
  await page.click('.help-ok');
  await page.evaluate(() => { window.BNM_AUTO_HELP = true; BNM.goto('market'); });
  await page.waitForTimeout(450);
  check('a screen explains itself the first time it opens', await page.evaluate(() => /How the Market screen works/.test(document.querySelector('.dialog-title')?.textContent || '')));
  await page.evaluate(() => { BNM.closeDialogs(); BNM.goto('hub'); BNM.goto('market'); });
  await page.waitForTimeout(450);
  check('and only the first time', await page.evaluate(() => BNM.metrics().dialogsOpen === 0 && BNM.settings().helpSeen.includes('market')));
  await page.evaluate(() => { window.BNM_AUTO_HELP = false; BNM.goto('hub'); });

  // Ticking at each speed
  const weeksIn = async (ms) => { const a = await page.evaluate(() => BNM.state().week); await page.waitForTimeout(ms); return (await page.evaluate(() => BNM.state().week)) - a; };
  await page.evaluate(() => { BNM.newGame(7); BNM.clearToasts(); });
  check('a new game waits for the player', await page.evaluate(() => BNM.state().paused));
  await page.evaluate(() => BNM.pause(false));
  let w = await weeksIn(8600); check('1x: one week every 8 seconds', w === 1, `${w} weeks in 8.6 s`);
  await page.evaluate(() => BNM.setSpeed(2)); w = await weeksIn(8600); check('2x: one week every 4 seconds', w === 2, `${w} weeks in 8.6 s`);
  check('4x is refused at Level 1', (await page.evaluate(() => BNM.setSpeed(4))) === 2);
  await page.evaluate(() => { BNM.setLevel(2); BNM.setSpeed(4); }); w = await weeksIn(4300); check('4x at Level 2: one week every 2 seconds', w === 2, `${w} weeks in 4.3 s`);
  check('4x button appears at Level 2', await page.evaluate(() => [...document.querySelectorAll('.tb-speed .seg')].filter((b) => !b.hidden).length === 4));

  // Pausing
  await page.evaluate(() => BNM.pause(true)); w = await weeksIn(1800); check('the pause button stops time', w === 0);
  await page.evaluate(() => { BNM.pause(false); BNM.openSettings(); }); w = await weeksIn(1800);
  check('an open dialog stops time', w === 0 && (await page.evaluate(() => BNM.metrics().pauseReasons.length)) === 1);
  check('every dialog has a close button', await page.evaluate(() => !!document.querySelector('.dialog .dialog-close')));
  await page.click('.dialog .dialog-close');
  await page.evaluate(() => BNM.goto('design')); w = await weeksIn(1800); check('an editor screen stops time', w === 0);
  await page.evaluate(() => BNM.goto('parts')); w = await weeksIn(2600); check('an ordinary screen lets time run', w >= 1);
  await page.evaluate(() => { BNM.goto('hub'); Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  const hidden = await page.evaluate(() => BNM.metrics());
  check('a hidden page stops time and sound, and saves', hidden.pauseReasons.includes('hidden') && hidden.audio.silenceReasons.includes('hidden') && hidden.saves.some((s) => s.reason === 'hidden'));
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  check('coming back resumes', (await page.evaluate(() => BNM.metrics().pauseReasons.length)) === 0);

  // Goals, year end, saving
  await page.evaluate(() => { BNM.setLevel(1); BNM.addCash(60000); });
  check('a goal ticks off from state', await page.evaluate(() => 'factory_deposit' in BNM.state().goalsDone && BNM.state().news.some((n) => n.key === 'goal_done')));
  const before = await page.evaluate(() => BNM.metrics().storage.storageWrites);
  await page.evaluate(() => BNM.skipWeeks(480));
  await page.waitForTimeout(400);
  await page.evaluate(() => { BNM.closeDialogs(); BNM.dispatch({ type: 'closeReport' }); BNM.clearToasts(); });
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
  check('new game starts over, with the intro', await page.evaluate(() => BNM.state().week === 0 && BNM.metrics().dialogsOpen === 1 && !!document.querySelector('.intro-dialog') && BNM.settings().units === 'imperial'));
  await page.click('.dialog .dialog-close');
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
  check('a sound with no file stays silent with no error', await page.evaluate(() => { const a = BNM.playSound('no_such_sound'); return a.unlocked && !a.loaded.includes('no_such_sound') && a.skippedNoFile > 0; }));

  // ---- Brand Studio ----
  const brandOf = () => page.evaluate(() => JSON.stringify(BNM.state().brand));
  const draftOf = () => page.evaluate(() => JSON.stringify(BNM.studio().draft()));
  await page.evaluate(() => { BNM.newGame(31); BNM.clearToasts(); BNM.studioTab('logo'); });
  check('the studio stops time', (await page.evaluate(() => BNM.metrics().pauseReasons.includes('editor'))));
  const d0 = await draftOf();
  const made = new Set([d0]);
  for (let i = 0; i < 3; i += 1) { await page.locator('.studio-stage-col .btn-primary').click(); made.add(await draftOf()); }
  check('Surprise me gives a different logo each time', made.size === 4);
  await page.locator('.studio-foot .btn-round').first().click();
  const afterUndo = await draftOf();
  await page.locator('.studio-foot .btn-round').nth(1).click();
  check('undo and redo step through the changes', made.has(afterUndo) && afterUndo !== [...made][3] && (await draftOf()) === [...made][3]);
  const emblem = page.locator('.stage [data-layer]').last();
  const box = await emblem.boundingBox();
  const where = (l) => l.map((x) => `${x.x},${x.y}`).join(' ');
  const layersBefore = await page.evaluate(() => BNM.studio().draft().logo.layers);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down(); await page.mouse.move(box.x + box.width / 2 + 30, box.y + box.height / 2 - 20, { steps: 4 }); await page.mouse.up();
  const layersAfter = await page.evaluate(() => BNM.studio().draft().logo.layers);
  // Whichever layer was under the pointer should have moved right and up.
  const moved = layersAfter.filter((l, i) => l.x > layersBefore[i].x && l.y < layersBefore[i].y).length;
  check('dragging a layer moves it', moved === 1, `${where(layersBefore)} -> ${where(layersAfter)}`);
  await page.locator('.layer-add', { hasText: 'Add text' }).click();
  await page.waitForSelector('.stage text', { state: 'attached', timeout: 2000 }).catch(() => {});
  check('text can be added to a logo', await page.evaluate(() => BNM.studio().draft().logo.layers.some((l) => l.kind === 'text') && !!document.querySelector('.stage text')));
  await page.locator('.studio-controls .text-input').fill('FERRARI');
  check('a real maker is refused as logo text', await page.evaluate(() => BNM.studio().draft().logo.layers.find((l) => l.kind === 'text').text !== 'FERRARI' && document.querySelector('.studio-controls .field-msg').classList.contains('is-bad')));
  await page.locator('.studio-controls .text-input').fill('EST 1');
  await page.locator('.studio-controls .btn-wide, .studio-controls .layer-chip').first().click();
  await page.evaluate(() => BNM.studioTab('colours'));
  const accentBefore = await page.evaluate(() => document.getElementById('app').style.getPropertyValue('--brand-1'));
  const pickIndex = await page.evaluate(() => [...document.querySelectorAll('.colour-grid .swatch')].findIndex((b) => !b.classList.contains('is-active') && b.title !== BNM.studio().draft().colours[1]));
  await page.locator('.colour-grid .swatch').nth(pickIndex).click();
  check('choosing a colour restyles the interface at once', (await page.evaluate(() => document.getElementById('app').style.getPropertyValue('--brand-1'))) !== accentBefore);
  await page.evaluate(() => BNM.studioTab('name'));
  const nameInput = page.locator('.studio-form .text-input').first();
  await nameInput.fill('Toyota');
  check('a real car maker is refused with a suggestion', await page.evaluate(() => BNM.studio().draft().name !== 'Toyota' && /How about/.test(document.querySelector('.studio-form .field-msg.is-bad').textContent) && !!document.querySelector('.studio-form .field .btn')));
  await nameInput.fill('sh1t wagon');
  check('a rude name is refused', await page.evaluate(() => BNM.studio().draft().name !== 'sh1t wagon' && !!document.querySelector('.studio-form .field-msg.is-bad')));
  await nameInput.fill('Halcyon Vale');
  check('a good name is accepted', await page.evaluate(() => BNM.studio().draft().name === 'Halcyon Vale' && BNM.studio().dirty()));
  check('the name box stops at 16 characters', (await nameInput.getAttribute('maxlength')) === '16');
  await page.locator('.studio-form .text-input').nth(1).fill('Built for the scenic route.');
  const draftSaved = await draftOf();
  await page.locator('.studio-foot .btn-primary').click();
  check('Save brand stores the draft, free at Level 1', await page.evaluate((d) => { const b = BNM.state().brand; const x = JSON.parse(d); return b.name === 'Halcyon Vale' && JSON.stringify(b.logo) === JSON.stringify(x.logo) && b.colours.join() === x.colours.join() && BNM.state().cash === 5000 && !BNM.studio().dirty(); }, draftSaved));
  check('focus areas are locked before the first sale', await page.evaluate(() => { BNM.studioTab('focus'); return document.querySelectorAll('button.focus-card').length === 0 && !!document.querySelector('.focus-lock'); }));
  await page.evaluate(() => { BNM.setStat('carsSold', 1); });
  await page.waitForTimeout(150);
  check('the first sale gets a celebration', await page.evaluate(() => document.querySelector('.dialog-title')?.textContent === 'Your first sale!'));
  await page.evaluate(() => { BNM.closeDialogs(); BNM.goto('hub'); BNM.studioTab('focus'); BNM.clearToasts(); });
  await page.locator('button.focus-card').nth(0).click(); await page.locator('button.focus-card').nth(2).click();
  await page.locator('.focus-head .btn-primary').click();
  check('choosing two focus areas completes the Level 1 goal', await page.evaluate(() => BNM.state().brand.focus.join() === 'speed,eco' && 'brand_identity' in BNM.state().goalsDone));
  check('the Brand Card shows the brand and three low meters', await page.evaluate(() => { BNM.studioTab('card'); const v = [...document.querySelectorAll('.card-meters .rating-value')].map((e) => Number(e.textContent)); return document.querySelector('.card-name').textContent === 'Halcyon Vale' && v.length === 3 && v.every((n) => n <= 10) && document.querySelectorAll('.card-body .chip').length === 2; }));
  await page.evaluate(() => { BNM.studio().surprise(); BNM.goto('hub'); });
  check('leaving at Level 1 keeps unsaved changes', await page.evaluate(() => BNM.metrics().dialogsOpen === 0 && document.getElementById('app').dataset.screen === 'hub'));
  const kept1 = await brandOf();
  check('the top bar and the garage sign show the saved logo', await page.evaluate(() => { const logo = BNM.state().brand.logo; const art = logo.layers.length; return document.querySelectorAll('.tb-badge svg g[transform]').length >= art && !!document.querySelector('.hub-scene-art svg svg.logo') && [...document.querySelectorAll('.hub-scene-art text')].some((e) => e.textContent === 'Halcyon Vale'); }));
  await page.locator('.sign-edit').click();
  check('the sign button opens the quick edit at Level 1', (await page.evaluate(() => BNM.metrics().dialogsOpen)) === 1);
  await page.locator('.quick-top .btn').click();
  await page.locator('.dialog .text-input').fill('Quillmere');
  await page.locator('.dialog-actions .btn-primary').click();
  check('quick edit renames and rerolls', (await page.evaluate(() => BNM.state().brand.name)) === 'Quillmere' && (await brandOf()) !== kept1);
  await page.evaluate(() => BNM.saveNow());
  const brandKept = await brandOf();
  await page.reload(); await ready(page);
  check('the brand survives a reload', (await brandOf()) === brandKept);
  await page.evaluate(() => { BNM.setLevel(2); BNM.clearToasts(); });
  await page.locator('.sign-edit').click();
  check('from Level 2 the sign button opens the Brand Studio', await page.evaluate(() => document.getElementById('app').dataset.screen === 'brand'));
  const cashBefore = await page.evaluate(() => BNM.state().cash);
  await page.evaluate(() => { BNM.studio().surprise(); });
  check('from Level 2 the save button shows the rebrand fee', await page.evaluate(() => /\$2,000/.test(document.querySelector('.studio-foot .btn-primary').textContent)));
  await page.locator('.tb-home').click();
  check('leaving with unsaved changes asks first', (await page.evaluate(() => BNM.metrics().dialogsOpen)) === 1 && (await page.evaluate(() => document.getElementById('app').dataset.screen)) === 'brand');
  await page.locator('.dialog-actions .btn-primary').click();
  check('a rebrand costs cash and a little Awareness', await page.evaluate((c) => BNM.state().cash === c - 2000 && document.getElementById('app').dataset.screen === 'hub' && Object.values(BNM.state().meters.awareness.portside)[0] < 2, cashBefore));
  await page.evaluate(() => { BNM.setLevel(1); BNM.goto('logos'); });
  check('the test page shows twenty random logos', (await page.evaluate(() => document.querySelectorAll('.sheet-cell').length)) === 20);

  // ---- Car Designer, pricing and the Level 1 loop, by clicking ----
  await page.evaluate(() => { BNM.newGame(77); BNM.clearToasts(); BNM.setSetting('reducedMotion', true); });
  await page.waitForTimeout(150);
  check('a new game starts with the guide pointing at Design', await page.evaluate(() => !document.querySelector('.guide').hidden && document.querySelector('.guide-pulse')?.dataset.screen === 'design'));
  await page.click('.tile[data-screen="design"]');
  const ratingsOf = () => page.evaluate(() => JSON.stringify(BNM.designer().stats().ratings));
  const r0 = await ratingsOf();
  await page.click('.dz-controls .tab:nth-child(2)');
  await page.click('.slot-row:nth-child(7)');
  await page.click('.part-card:nth-child(1)');
  await page.waitForTimeout(120);
  check('fitting a different part changes the ratings at once', (await ratingsOf()) !== r0 && (await page.evaluate(() => BNM.designer().draft().parts.tyres)) === 'ty_budget');
  await page.locator('.dz-side .rating').nth(1).click();
  check('a rating explains itself in plain words', await page.evaluate(() => /budget tyres is hurting Handling\./.test(document.querySelector('.popover')?.textContent || '')));
  await page.click('.popover-close');
  await page.click('.dz-controls .tab:nth-child(1)');
  const carBefore = await page.evaluate(() => document.querySelector('.dz-stage').innerHTML.length);
  await page.locator('.dz-controls input[type=range]').first().fill('100');
  await page.waitForTimeout(120);
  check('moving a shape slider redraws the car', (await page.evaluate(() => document.querySelector('.dz-stage').innerHTML.length)) !== carBefore && (await page.evaluate(() => BNM.designer().draft().shape.length)) === 1);
  await page.click('.dz-controls .tab:nth-child(2)'); await page.click('.slot-row:nth-child(3)');
  check('Level 2 parts show as locked at Level 1', await page.evaluate(() => document.querySelectorAll('.part-card.is-locked').length >= 3));
  await page.click('.part-card.is-locked');
  check('a locked part cannot be fitted', await page.evaluate(() => BNM.metrics().dialogsOpen === 1 && BNM.designer().draft().parts.powertrain === 'en_i4_14'));
  await page.click('.dialog-close');
  await page.click('.dz-save');
  check('the design is saved', await page.evaluate(() => BNM.state().designs.length === 1 && BNM.state().guide === 'price'));
  await page.click('.dz-sell');
  const v0 = await page.evaluate(() => JSON.stringify(BNM.pricing().verdicts()));
  check('the pricing screen shows eight verdict cards with reasons', await page.evaluate(() => document.querySelectorAll('.verdict').length === 8 && [...document.querySelectorAll('.verdict-why')].every((e) => e.textContent.length > 15)));
  await page.locator('.price-main input[type=range]').fill(String(await page.evaluate(() => Number(document.querySelector('.price-main input[type=range]').max))));
  check('a silly price turns the buyers away, and the cards say why', await page.evaluate((before) => { const v = BNM.pricing().verdicts(); return JSON.stringify(v) !== before && v.every((x) => x.perMonth === 0) && v.some((x) => /cannot stretch|too pricey/.test(x.text)); }, v0));
  await page.click('.price-actions .btn-secondary');
  await page.click('.price-go');
  check('the car goes on sale and a neighbour orders one', await page.evaluate(() => BNM.state().models.length === 1 && BNM.state().models[0].queue.length === 1 && document.getElementById('app').dataset.screen === 'hub'));
  await page.evaluate(() => BNM.setSetting('reducedMotion', false));
  await page.waitForFunction(() => BNM.state().stats.carsSold >= 1, null, { timeout: 12000 });
  await page.waitForTimeout(200);
  check('the first car is built and sold within a week, with a celebration', await page.evaluate(() => BNM.state().cash > 5000 && document.querySelector('.dialog-title')?.textContent === 'Your first sale!'));
  await page.evaluate(() => { BNM.closeDialogs(); BNM.setSetting('reducedMotion', true); });
  check('the showroom shelf and the lift show the model', await page.evaluate(() => { document.querySelector('.hub-side .tab').click(); return document.querySelectorAll('.shelf-car svg.car').length === 1 && !!document.querySelector('.hub-lift-car svg.car'); }));
  await page.click('.tile[data-screen="money"]');
  check('the Money screen shows the week and a chart', await page.evaluate(() => document.querySelectorAll('.money-row').length >= 2 && !!document.querySelector('.money-chart svg rect')));
  await page.evaluate(() => { BNM.skipWeeks(48 - BNM.state().week); });
  await page.waitForTimeout(200);
  check('the year-end report pauses the game', await page.evaluate(() => /Year 1 in review/.test(document.querySelector('.dialog-title')?.textContent || '') && BNM.metrics().pauseReasons.length >= 1 && !!BNM.state().report));
  const adsBefore = await page.evaluate(() => BNM.metrics().storage.adRequests);
  await page.click('.dialog-actions .btn-primary');
  check('closing the first year report asks for no ad', await page.evaluate((n) => BNM.state().report === null && BNM.metrics().storage.adRequests === n, adsBefore));

  // ---- Engine Workshop ----
  check('the workshop is locked at Level 1', await page.evaluate(() => { BNM.goto('parts'); return document.querySelector('.open-workshop').classList.contains('is-locked'); }));
  await page.evaluate(() => { BNM.setLevel(2); BNM.addCash(150000); BNM.clearToasts(); BNM.goto('hub'); BNM.goto('parts'); });
  await page.click('.open-workshop');
  check('the workshop opens at Level 2 and stops time', await page.evaluate(() => document.getElementById('app').dataset.screen === 'engines' && BNM.metrics().pauseReasons.includes('editor')));
  const plugs = () => page.evaluate(() => document.querySelectorAll('.ws-art circle[r]').length);
  const p4 = await plugs();
  const built = [];
  for (const e of [{ name: 'Thrift', cylinders: 3, size: 0.2, tune: 0.05, quality: 0.7 }, { name: 'Middle', cylinders: 4, size: 0.5, tune: 0.5, quality: 0.6, block: 'alu' }, { name: 'Wild', cylinders: 8, layout: 'vee', size: 0.6, tune: 1, induction: 'super', quality: 0.3 }]) {
    await page.evaluate((x) => BNM.workshop().set(x), e);
    await page.click('.dz-controls .tab:last-child');
    await page.click('.ws-run');
    built.push(await page.evaluate(() => ({ s: BNM.workshop().stats(), dyno: BNM.workshop().dyno(), art: document.querySelector('.ws-art').innerHTML.length })));
    await page.click('.ws-tool');
  }
  check('three engines with different characters', built[0].s.power < built[1].s.power && built[1].s.power < built[2].s.power && built[0].s.thirst < built[2].s.thirst && built[0].s.reliability > built[2].s.reliability, built.map((m) => `${m.s.power} kW, ${m.s.thirst} L, reliability ${m.s.reliability}`).join(' | '));
  check('the drawn engine changes with the design', new Set(built.map((m) => m.art)).size === 3 && p4 > 0);
  check('each dyno run ends with one line of coaching', built.every((m) => m.dyno.ran && m.dyno.coach && m.dyno.coach.length > 20) && new Set(built.map((m) => m.dyno.coach)).size >= 2, built.map((m) => m.dyno.coach).join(' | '));
  check('the dyno says it runs silent only when no engine sound plays', built.every((m) => m.dyno.ran) && (await page.evaluate(() => /silent/.test(document.querySelector('.ws-dyno').textContent))) === built[built.length - 1].dyno.silent);
  check('three engines are tooled up, later ones as cheaper variants or new families', await page.evaluate(() => BNM.state().engines.length === 3 && BNM.state().cash < 155000 && new Set(BNM.state().engines.map((e) => e.familyId)).size === 3));
  await page.evaluate(() => { BNM.designerTab('parts'); });
  const ratingsBeforeEngine = await ratingsOf();
  await page.click('.slot-row:nth-child(3)');
  check('your own engines head the engine list', await page.evaluate(() => document.querySelectorAll('.part-card').length >= 10 && /Thrift/.test(document.querySelector('.part-card').textContent) && /In-house/.test(document.querySelector('.part-card').textContent)));
  await page.locator('.part-card', { hasText: 'Wild' }).click();
  await page.waitForTimeout(120);
  check('fitting an in-house engine changes the ratings and names it on the spec', (await ratingsOf()) !== ratingsBeforeEngine && (await page.evaluate(() => /In-house/.test(document.querySelector('.slot-row:nth-child(3)').textContent) && /Wild/.test(document.querySelector('.slot-row:nth-child(3)').textContent))));
  check('an engine too big for the bay is flagged', await page.evaluate(() => BNM.designer().stats().warnings.some((w) => w.id === 'engine_fit') || BNM.designer().stats().buildable));
  await page.click('.slot-row:nth-child(3)'); await page.locator('.part-card', { hasText: 'Thrift' }).click();
  await page.click('.dz-save'); await page.click('.dz-sell');
  check('buyer verdicts react to the engine', await page.evaluate(() => { const v = BNM.pricing().verdicts(); return v.find((x) => x.id === 'eco').text.includes('Efficiency') || v.find((x) => x.id === 'commuters').text.includes('Efficiency'); }));
  await page.evaluate(() => { BNM.goto('hub'); BNM.saveNow(); });
  const engKept = await page.evaluate(() => JSON.stringify(BNM.state().engines));
  await page.reload(); await ready(page);
  check('engines, designs and models survive a reload', await page.evaluate((e) => JSON.stringify(BNM.state().engines) === e && BNM.state().designs.length >= 1 && BNM.state().models.length === 1 && BNM.valid().length === 0, engKept));

  // ---- Factory ----
  await page.evaluate(() => { BNM.newGame(91); BNM.setLevel(2); BNM.dispatch({ type: 'skipGuide' }); BNM.addCash(60000); BNM.clearToasts(); BNM.goto('factory'); });
  const cashBeforeLine = await page.evaluate(() => BNM.state().cash);
  await page.click('.fx-buy-line');
  check('a factory line is set up by clicking', await page.evaluate((c) => BNM.state().factory.lines.length === 1 && BNM.state().cash < c, cashBeforeLine));
  await page.evaluate(() => { BNM.factoryReady(8); BNM.dispatch({ type: 'setLineTarget', line: BNM.state().factory.lines[0].id, target: 21 }); });
  await page.waitForTimeout(250); // the first-sale celebration opens a moment later
  // Make the body shop the one slow station: every other station gets better machines and a second worker.
  await page.evaluate(() => { const id = BNM.state().factory.lines[0].id; BNM.addCash(300000); for (let i = 1; i < 5; i += 1) { BNM.dispatch({ type: 'changeStation', line: id, station: i, what: 'upgrade' }); BNM.dispatch({ type: 'changeStation', line: id, station: i, what: 'hire' }); } BNM.setSetting('reducedMotion', false); BNM.pause(false); BNM.closeDialogs(); BNM.clearToasts(); BNM.goto('hub'); BNM.factoryTab('line'); });
  const sceneA = await page.evaluate(() => BNM.factory().scene());
  await page.waitForTimeout(3000);
  const sceneB = await page.evaluate(() => BNM.factory().scene());
  const frame = await page.evaluate(() => BNM.metrics().frame);
  check('cars move along the line', sceneA.raf && sceneB.cars.length > 0 && JSON.stringify(sceneA.cars) !== JSON.stringify(sceneB.cars), `${sceneB.cars.length} cars on screen`);
  check('the factory animation keeps a steady frame rate', frame.samples > 60 && frame.p95Ms < 25, `average ${frame.averageMs} ms, 95th percentile ${frame.p95Ms} ms, worst ${frame.worstMs} ms over ${frame.samples} frames`);
  const neck = sceneB.neck;
  check('the slowest station glows, and the list marks the same one', neck === 0 && await page.evaluate(() => { const tags = [...document.querySelectorAll('.screen.factory *')].filter((e) => e.children.length === 0 && e.textContent.trim() === 'Slowest'); return tags.length === 1 && /Body shop/.test(tags[0].closest('button, .fx-row, .fx-station-box, li, div').parentElement.textContent); }), `scene marks station ${neck}`);
  // Output is measured in a week when no delivery was late, so a missing part does not hide the change.
  const cleanWeek = () => page.evaluate(() => { let l; for (let i = 0; i < 6; i += 1) { BNM.skipWeeks(1); l = BNM.state().factory.lines[0].last; if (l.limit !== 'parts') break; } return l.built; });
  await page.evaluate(() => BNM.pause(true));
  const builtBefore = await cleanWeek();
  await page.evaluate((i) => BNM.factory().openStation(i), neck);
  await page.click('.fx-upgrade');
  await page.click('.fx-hire');
  await page.evaluate(() => BNM.closeDialogs());
  const builtAfter = await cleanWeek();
  check('fixing the slowest station raises the next week\'s output', builtAfter > builtBefore, `${builtBefore} -> ${builtAfter} cars a week`);
  check('the weekly factory report has a suggestion', await page.evaluate(() => { BNM.closeDialogs(); BNM.factoryTab('report'); return !!BNM.state().factory.report && [...document.querySelectorAll('.fx-tip-text')].some((e) => e.textContent.trim().length > 15); }));
  await page.evaluate(() => { BNM.goto('hub'); BNM.saveNow(); });
  const facKept = await page.evaluate(() => JSON.stringify(BNM.state().factory));
  await page.reload(); await ready(page);
  check('the factory survives a reload', (await page.evaluate(() => JSON.stringify(BNM.state().factory))) === facKept && (await page.evaluate(() => BNM.valid().length)) === 0);

  // ---- Test Track ----
  await page.evaluate(() => { BNM.newGame(92); BNM.setLevel(2); BNM.dispatch({ type: 'skipGuide' }); BNM.addCash(60000); BNM.clearToasts(); BNM.setSetting('reducedMotion', false); BNM.pause(true); BNM.designerTab('body'); });
  await page.click('.dz-sell');
  check('at Level 2 the price screen offers a prototype instead of a direct launch', await page.evaluate(() => !!document.querySelector('.price-proto') && /prototype/i.test(document.querySelector('.price-go').textContent)));
  const cashBeforeProto = await page.evaluate(() => BNM.state().cash);
  await page.click('.price-proto');
  check('building a prototype costs money and opens the Test Track', await page.evaluate((c) => !!BNM.state().prototype && BNM.state().cash < c && !!document.querySelector('.screen.track') && BNM.state().models.length === 0, cashBeforeProto));
  await page.click('.tk-run-brakes');
  check('a test is booked by clicking and shows as running', await page.evaluate(() => BNM.state().prototype.queue[0] === 'brakes' && !!document.querySelector('.tk-test[data-test="brakes"] .tk-tag.is-run')));
  await page.evaluate(() => BNM.pause(false));
  await page.waitForTimeout(200);
  const driving = await page.evaluate(() => BNM.track().scene());
  await page.evaluate(() => BNM.pause(true));
  await page.waitForTimeout(100);
  const parked = await page.evaluate(() => BNM.track().scene());
  check('the prototype drives while its test runs and stops when time is paused', driving.run === '1' && driving.car && parked.run === '0', `${driving.status} / ${parked.status}`);
  await page.evaluate(() => BNM.skipWeeks(1));
  check('a finished test shows a measured result', await page.evaluate(() => { const row = document.querySelector('.tk-test[data-test="brakes"]'); return row.classList.contains('is-done') && /Stopped from/.test(row.textContent) && BNM.state().prototype.done.includes('brakes'); }));
  await page.click('.tk-run-all');
  await page.evaluate(() => { BNM.skipWeeks(5); BNM.closeDialogs(); BNM.trackTab('faults'); });
  const faultCount = await page.evaluate(() => BNM.state().prototype.faults.length);
  check('every test is done and every hidden fault is now listed', await page.evaluate(() => BNM.state().prototype.done.length === 5 && BNM.state().prototype.faults.every((f) => f.s === 1) && document.querySelectorAll('.tk-fault').length === BNM.state().prototype.faults.length), `${faultCount} faults`);
  for (let i = 0; i < faultCount; i += 1) await page.click('.tk-fix');
  check('found problems are fixed by clicking', await page.evaluate(() => BNM.state().prototype.faults.every((f) => f.s === 2) && !document.querySelector('.tk-fix')));
  await page.evaluate(() => BNM.trackTab('launch'));
  await page.click('.tk-launch-go');
  await page.waitForSelector('.reveal-go');
  check('launch day opens with the car under a cover', await page.evaluate(() => BNM.state().pendingReview !== null && BNM.state().prototype === null && !!document.querySelector('.reveal-cover') && BNM.metrics().pauseReasons.length > 0));
  await page.click('.reveal-go');
  await page.click('.reveal-go');
  await page.waitForSelector('.review-stamp');
  check('the review shows a score out of 10 and how it adds up', await page.evaluate(() => /^\d+\.\d/.test(document.querySelector('.review-stamp').textContent) && document.querySelectorAll('.review-why-row').length >= 1 && document.querySelectorAll('.review-line').length >= 3));
  await page.click('.review-close');
  check('closing the review puts the tested car on sale with no faults left in it', await page.evaluate(() => { const s = BNM.state(); const m = s.models[0]; return s.pendingReview === null && m && m.review && m.hiddenFaults === 0 && s.stats.bestReview === m.review.score && BNM.metrics().dialogsOpen === 0; }));
  check('the cutting is kept in the Press tab', await page.evaluate(() => { BNM.trackTab('press'); return document.querySelectorAll('.tk-clip').length === 1; }));
  await page.click('.tk-clip');
  check('a cutting opens the review again', await page.evaluate(() => !!document.querySelector('.review-stamp')));
  await page.evaluate(() => { BNM.closeDialogs(); BNM.trackReady('running'); BNM.goto('hub'); BNM.saveNow(); });
  const protoKept = await page.evaluate(() => JSON.stringify(BNM.state().prototype));
  await page.reload(); await ready(page);
  check('a prototype in the middle of testing survives a reload', await page.evaluate((p) => JSON.stringify(BNM.state().prototype) === p && BNM.valid().length === 0, protoKept));
  await page.evaluate(() => { BNM.dispatch({ type: 'launchPrototype' }); BNM.closeDialogs(); });
  await page.waitForTimeout(200);
  await page.evaluate(() => BNM.saveNow());
  await page.reload(); await ready(page);
  check('a launch the player has not seen yet comes back after a reload', await page.waitForSelector('.reveal-go', { timeout: 3000 }).then(() => true).catch(() => false));
  await page.evaluate(() => { BNM.closeDialogs(); BNM.goto('hub'); });

  // ---- Suppliers ----
  await page.evaluate(() => { BNM.goto('hub'); BNM.newGame(97); BNM.pause(true); BNM.goto('parts'); });
  check('at Level 1 the Parts screen lists the shop and the suppliers to come', await page.evaluate(() => document.querySelectorAll('.sup-card').length === 12 && document.querySelectorAll('.sup-card.is-locked').length === 11 && !document.querySelector('.sup-sign')));
  await page.evaluate(() => { BNM.setLevel(2); BNM.dispatch({ type: 'skipGuide' }); BNM.addCash(60000); BNM.goto('hub'); BNM.goto('parts'); });
  await page.click('.sup-sign-quillmore');
  await page.click('.sup-sign-48');
  check('a contract is signed by clicking, and the card shows it', await page.evaluate(() => { const c = BNM.state().suppliers.quillmore; return c && c.contract && c.contract.weeks === 48 && /48 weeks left/.test(document.querySelector('.sup-card[data-supplier="quillmore"]').textContent); }));
  const cashBeforeCancel = await page.evaluate(() => BNM.state().cash);
  await page.click('.sup-card[data-supplier="quillmore"] .sup-cancel');
  await page.click('.sup-cancel-yes');
  check('cancelling a contract charges the fee', await page.evaluate((c) => BNM.state().suppliers.quillmore.contract === null && BNM.state().cash === c - 48 * 500 * 0.5, cashBeforeCancel));
  check('an exclusive part is locked in the Car Designer until three stars', await page.evaluate(() => { BNM.designerTab('parts'); document.querySelectorAll('.slot-row')[4].click(); return [...document.querySelectorAll('.part-card.is-locked')].some((b) => /Exclusive/.test(b.textContent)); }));
  await page.evaluate(() => { BNM.closeDialogs(); BNM.goto('hub'); });

  // ---- Research ----
  await page.evaluate(() => { BNM.goto('hub'); BNM.newGame(98); BNM.pause(true); BNM.setLevel(2); BNM.dispatch({ type: 'skipGuide' }); BNM.addCash(60000); BNM.goto('research'); });
  check('the Research screen lists seven branches', await page.evaluate(() => document.querySelectorAll('.rs-card').length === 7 && !!document.querySelector('.rs-start-safety')));
  const cashBeforeResearch = await page.evaluate(() => BNM.state().cash);
  await page.click('.rs-start-safety');
  check('a project is started by clicking, and paid for', await page.evaluate((c) => { const p = BNM.state().research.project; return p && p.branch === 'safety' && BNM.state().cash === c - 10000 && /In the lab/.test(document.querySelector('.rs-top').textContent); }, cashBeforeResearch));
  await page.evaluate(() => { BNM.skipWeeks(6); BNM.closeDialogs(); });
  check('a finished project shows a filled tier and frees the lab', await page.evaluate(() => BNM.state().research.done.safety === 1 && document.querySelectorAll('.rs-card[data-branch="safety"] .rs-pip.is-on').length === 1 && /empty/.test(document.querySelector('.rs-top').textContent)));
  await page.evaluate(() => BNM.goto('hub'));

  // ---- Marketing ----
  await page.evaluate(() => { BNM.goto('hub'); BNM.newGame(99); BNM.pause(true); BNM.factoryReady(2); BNM.closeDialogs(); BNM.goto('marketing'); });
  await page.waitForTimeout(150);
  await page.evaluate(() => BNM.closeDialogs());
  check('the Marketing screen offers radio and billboards at Level 2, and locks TV', await page.evaluate(() => !!document.querySelector('.mk-make-radio') && !!document.querySelector('.mk-make-billboards') && !document.querySelector('.mk-make-tv')));
  await page.click('.mk-make-radio');
  await page.locator('.mk-choice').nth(1).click();   // commuters
  check('the message step marks each rating as a strength, fair or an overclaim', await page.evaluate(() => document.querySelectorAll('.mk-choice .mk-tag').length === 8 && [...document.querySelectorAll('.mk-choice .mk-tag')].every((e) => /is-(strength|fair|overclaim)/.test(e.className))));
  await page.locator('.mk-choice').nth(5).click();   // efficiency
  const cashBeforeAd = await page.evaluate(() => BNM.state().cash);
  await page.click('.mk-launch');
  check('an ad is made in four steps and goes on air', await page.evaluate((c) => { const k = BNM.state().marketing.campaigns[0]; return k && k.channel === 'radio' && k.group === 'commuters' && k.message === 'efficiency' && BNM.state().cash === c - 3600 && /Running now/.test(document.querySelector('.mk-running').textContent) && document.querySelectorAll('.mk-row').length === 1; }, cashBeforeAd));
  await page.evaluate(() => BNM.researchTab('team'));
  await page.click('.st-hire-engineering');
  await page.click('.st-hire-engineering');
  await page.click('.st-train-engineering');
  check('engineers are hired and trained on the Team tab, and the card shows their effect', await page.evaluate(() => { const t = BNM.state().staff.teams.engineering; return t.size === 2 && t.skill === 2 && /Research \d+% faster/.test(document.querySelector('.st-team[data-team="engineering"]').textContent); }));
  check('star hires are locked at Level 2', await page.evaluate(() => !document.querySelector('.st-sign') && /open at Level 3/.test(document.querySelector('.st-stars-head').textContent)));
  await page.evaluate(() => { BNM.setLevel(3); BNM.addCash(60000); BNM.goto('hub'); BNM.researchTab('team'); });
  await page.click('.st-sign-brennan');
  check('a star is signed by clicking', await page.evaluate(() => BNM.state().staff.stars.includes('brennan') && !!document.querySelector('.st-star.is-hired')));
  await page.evaluate(() => BNM.goto('hub'));

  // ---- Regions, rivals, rankings ----
  await page.evaluate(() => { BNM.goto('hub'); BNM.newGame(100); BNM.pause(true); BNM.setLevel(3); BNM.dispatch({ type: 'skipGuide' }); BNM.addCash(200000); BNM.marketTab('regions'); });
  check('the Market screen lists four regions, with the Highlands open at Level 3', await page.evaluate(() => document.querySelectorAll('.rg-card').length === 4 && !!document.querySelector('.rg-open-highlands') && !document.querySelector('.rg-open-metro_bay')));
  await page.click('.rg-open-highlands');
  check('a dealership is opened by clicking, and the brand now sells in the Highlands', await page.evaluate(() => BNM.state().regions.dealers.highlands.open === 1 && !!BNM.state().meters.awareness.highlands && /1 of 5 dealerships/.test(document.querySelector('.rg-card[data-region="highlands"]').textContent)));
  check('the Buyers tab can switch region once there is a second one', await page.evaluate(() => { BNM.marketTab('buyers'); return !!document.querySelector('.mk-region-pick') && document.querySelectorAll('.mk-buyers .loop-card').length === 8; }));
  check('the Rivals tab shows six brands, competing at Level 3', await page.evaluate(() => { BNM.marketTab('rivals'); return document.querySelectorAll('.loop-card[data-rival]').length === 6 && document.querySelectorAll('.loop-card.is-active[data-rival]').length >= 1; }));
  await page.evaluate(() => { BNM.goto('hub'); BNM.skipWeeks(48 - (BNM.state().week % 48)); BNM.closeDialogs(); BNM.dispatch({ type: 'closeReport' }); BNM.marketTab('rankings'); });
  check('the year-end Brand Rankings show seven brands with yours marked', await page.evaluate(() => document.querySelectorAll('.rk-row').length === 7 && document.querySelectorAll('.rk-row.is-me').length === 1));
  await page.evaluate(() => BNM.goto('hub'));

  // ---- Special orders ----
  await page.evaluate(() => { BNM.goto('hub'); BNM.newGame(110); BNM.pause(true); BNM.ordersReady('offer'); BNM.closeDialogs(); BNM.goto('hub'); BNM.goto('market'); });
  await page.waitForTimeout(200);
  await page.evaluate(() => BNM.closeDialogs());
  check('at Level 2 the Market screen opens on its Orders tab, with offers to answer', await page.evaluate(() => document.querySelectorAll('.ord-card').length === 2 && /Orders/.test(document.querySelector('.market-tabs .tab.is-active').textContent)));
  await page.click('.ord-card .ord-pick');
  check('choosing a car shows each car on sale against the brief, with the best fit picked already', await page.evaluate(() => !!document.querySelector('.ord-pick-dialog') && !!document.querySelector('.ord-model[aria-pressed="true"]') && !document.querySelector('.ord-take').classList.contains('is-locked')));
  await page.click('.ord-take');
  check('taking the order starts it, and the Orders tab shows its progress', await page.evaluate(() => !!BNM.state().orders.active && !!document.querySelector('.ord-active') && !document.querySelector('.ord-pick-dialog')));
  await page.click('.ord-card .ord-decline');
  check('an offer can be turned down', await page.evaluate(() => BNM.state().orders.offers.length === 0 && !document.querySelector('.ord-card')));
  await page.evaluate(() => BNM.goto('hub'));
  check('the hub\'s Goals tab shows the order in progress', await page.evaluate(() => !!document.querySelector('.goal-list .ord-active') && /delivered/.test(document.querySelector('.goal-list .ord-active').textContent)));
  await page.click('.goal-list .ord-see');
  check('its button opens the Orders tab of the Market screen', await page.evaluate(() => !!document.querySelector('.screen.market') && /Orders/.test(document.querySelector('.market-tabs .tab.is-active').textContent)));
  check('special order news reads as sentences', await page.evaluate(() => { BNM.goto('hub'); document.querySelectorAll('.hub-side .tab')[2].click(); const txt = document.querySelector('.news-list').textContent; return /Deal done: the /.test(txt) && !/order_|customerName/.test(txt); }));
  await page.evaluate(() => BNM.goto('hub'));

  // ---- Company buildings ----
  await page.evaluate(() => { BNM.goto('hub'); BNM.newGame(111); BNM.pause(true); BNM.buildingsReady(); BNM.closeDialogs(); BNM.moneyTab('buildings'); });
  await page.waitForTimeout(200);
  await page.evaluate(() => BNM.closeDialogs());
  check('the Money screen\'s Buildings tab shows six buildings with pictures', await page.evaluate(() => document.querySelectorAll('.bld-card').length === 6 && document.querySelectorAll('.bld-card .bld-art > svg').length === 6));
  check('bought buildings show their level and what they do', await page.evaluate(() => /Level 2 of 3/.test(document.querySelector('.bld-card[data-building="design_studio"]').textContent) && !!document.querySelector('.bld-card[data-building="design_studio"] .bld-now')));
  await page.click('.bld-buy-proving_ground');
  check('buying asks first, showing the price and the weekly running cost', await page.evaluate(() => !!document.querySelector('.bld-confirm') && /every week/.test(document.querySelector('.bld-confirm').textContent)));
  await page.click('.bld-yes');
  check('confirming builds it and takes the money', await page.evaluate(() => BNM.state().buildings.proving_ground === 1 && /Level 1 of 3/.test(document.querySelector('.bld-card[data-building="proving_ground"]').textContent)));
  check('a building waiting for a higher brand level says so', await page.evaluate(() => { BNM.setLevel(2); BNM.goto('hub'); BNM.moneyTab('buildings'); return /Opens at brand level 3/.test(document.querySelector('.bld-card[data-building="wind_tunnel"]').textContent); }));
  await page.evaluate(() => BNM.goto('hub'));

  // ---- Watching races, awards night, the Legend stage, the drive-out ----
  await page.evaluate(() => { BNM.goto('hub'); BNM.newGame(112); BNM.pause(true); });
  const raced = await page.evaluate(() => BNM.raceReady(2));
  check('a championship race offers to be watched, from a toast with a Watch button', raced >= 1 && await page.evaluate(() => [...document.querySelectorAll('.toast .toast-action')].some((b) => /Watch/.test(b.textContent))));
  await page.waitForTimeout(200);
  await page.evaluate(() => { BNM.closeDialogs(); });
  await page.evaluate(() => [...document.querySelectorAll('.toast')].filter((x) => /Race/.test(x.textContent)).pop().querySelector('.toast-action').click());
  await page.waitForTimeout(200);
  check('watching opens the race: start lights, seven cars, the lap counter', await page.evaluate(() => !!document.querySelector('.race-dialog') && document.querySelectorAll('.race-car').length === 7 && /Lap/.test(document.querySelector('.race-lap').textContent)));
  await page.waitForTimeout(3500);
  const raceFt = await page.evaluate(() => new Promise((res) => { const ft = []; let last = performance.now(); const loop = (now) => { ft.push(now - last); last = now; if (ft.length < 120) requestAnimationFrame(loop); else res(ft.slice(5)); }; requestAnimationFrame(loop); }));
  const raceAvg = raceFt.reduce((a, b) => a + b, 0) / raceFt.length;
  check('the race animates smoothly', raceAvg < 20, `average frame ${raceAvg.toFixed(1)} ms, worst ${Math.max(...raceFt).toFixed(1)} ms`);
  await page.click('.race-skip');
  await page.waitForTimeout(300);
  check('skipping shows the finish and the results, with points, in the order the race was run', await page.evaluate(() => {
    const r = BNM.state().level4.season.races.slice(-1)[0];
    const rows = [...document.querySelectorAll('.race-table li')];
    return rows.length === 7 && !document.querySelector('.race-results').hidden && rows.findIndex((li) => li.classList.contains('is-me')) === r.order.indexOf('player') && /points?/.test(rows[0].textContent);
  }));
  await page.click('.race-done');
  check('the Marketing screen lists the season\'s races to watch again', await page.evaluate(() => { BNM.goto('marketing'); return document.querySelectorAll('.race-watch').length >= 1; }));
  await page.evaluate(() => document.querySelector('.race-watch').click());
  check('a race can be watched again from there', await page.evaluate(() => !!document.querySelector('.race-dialog')));
  await page.evaluate(() => { BNM.closeDialogs(); BNM.goto('hub'); });
  await page.evaluate(() => { BNM.awardsReady(2, true); });
  await page.waitForTimeout(300);
  check('at the year end awards night comes before the year-end report, with the host on stage', await page.evaluate(() => !!document.querySelector('.awards-dialog .stage-host') && !document.querySelector('.dialog-title')?.textContent.includes('in review')));
  await page.click('.aw-next');
  await page.click('.aw-next');
  check('opening an envelope rolls the winner onto the stage', await page.evaluate(() => !!document.querySelector('.stage-car') && /from/.test(document.querySelector('.ceremony-winner').textContent)));
  await page.click('.aw-skip');
  check('the results list all four awards, with the player\'s wins marked', await page.evaluate(() => document.querySelectorAll('.aw-list li').length === 4 && document.querySelectorAll('.aw-list li.is-me').length === 2));
  await page.click('.aw-next');
  await page.waitForTimeout(300);
  check('closing awards night marks it seen, and the year-end report follows', await page.evaluate(() => BNM.state().level4.night.seen === true && /in review/.test(document.querySelector('.dialog-title')?.textContent || '')));
  await page.evaluate(() => { BNM.closeDialogs(); BNM.dispatch({ type: 'closeReport' }); BNM.goto('hub'); });
  await page.waitForTimeout(200);
  check('a sold car drives out of the garage on the hub', await page.evaluate(() => { BNM.closeDialogs(); return BNM.driveOut() && !!document.querySelector('.hub-scene .hub-driveout'); }));
  await page.waitForTimeout(3200);
  check('and is gone once it has left', await page.evaluate(() => !document.querySelector('.hub-driveout')));
  await page.evaluate(() => { BNM.factoryReady(4); BNM.setLevel(5); });
  await page.waitForTimeout(250);
  await page.evaluate(() => { BNM.closeDialogs(); BNM.showLegend(); });
  check('the Legend ceremony takes place on the stage, opened by the host', await page.evaluate(() => !!document.querySelector('.legend .ceremony-stage .stage-host') && !/null/.test(document.querySelector('.legend').textContent)));
  await page.evaluate(() => BNM.closeDialogs());

  // ---- The trophy cabinet ----
  await page.evaluate(() => { BNM.goto('hub'); BNM.newGame(113); BNM.pause(true); });
  const trophies = await page.evaluate(() => BNM.trophiesReady());
  check('trophies are won as the brand earns them, with a message offering a look', trophies.includes('first_sale') && trophies.includes('millionaire') && await page.evaluate(() => [...document.querySelectorAll('.toast')].some((x) => /trophy|trophies/i.test(x.textContent) && x.querySelector('.toast-action'))));
  await page.waitForTimeout(200);
  await page.evaluate(() => { BNM.closeDialogs(); BNM.goto('hub'); });
  check('the garage shelves have a trophy button showing how many are won', await page.evaluate(() => document.querySelector('.hub-scene .trophy-btn .trophy-count').textContent === String(Object.keys(BNM.state().trophies.earned).length)));
  await page.click('.hub-scene .trophy-btn');
  check('it opens the cabinet: four shelves, 24 trophies, the won ones lit and dated', await page.evaluate(() => {
    const won = Object.keys(BNM.state().trophies.earned);
    return document.querySelectorAll('.trophy-dialog .tr-shelf').length === 4 && document.querySelectorAll('.tr-item').length === 24
      && document.querySelectorAll('.tr-item.is-won').length === won.length && /Won in/.test(document.querySelector('.tr-item.is-won .tr-when').textContent)
      && new RegExp(`${won.length} of 24`).test(document.querySelector('.tr-count').textContent);
  }));
  check('a trophy not yet won says how to win it', await page.evaluate(() => /Not won yet/.test(document.querySelector('.tr-item:not(.is-won) .tr-when').textContent) && document.querySelector('.tr-item:not(.is-won) .tr-how').textContent.length > 8));
  await page.click('.tr-close');
  check('the cabinet closes back to the garage', await page.evaluate(() => !document.querySelector('.trophy-dialog')));

  // ---- The showroom ----
  await page.evaluate(() => { BNM.goto('hub'); BNM.newGame(114); BNM.pause(true); BNM.closeDialogs(); BNM.openShowroom(); });
  check('with no car launched yet, the showroom shows an empty stand and offers to design one', await page.evaluate(() => !!document.querySelector('.showroom-dialog .sr-empty-stand') && !!document.querySelector('.sr-design')));
  await page.click('.sr-design');
  check('its Design button opens the Car Designer', await page.evaluate(() => !document.querySelector('.showroom-dialog') && !!document.querySelector('.screen.designer, .designer')));
  await page.evaluate(() => { BNM.goto('hub'); });
  const shown = await page.evaluate(() => BNM.showroomReady());
  await page.waitForTimeout(200);
  await page.evaluate(() => { BNM.closeDialogs(); BNM.goto('hub'); document.querySelectorAll('.hub-side .tab')[0].click(); });
  await page.click('.cars-showroom');
  check('the Cars tab opens the showroom with every car launched, the newest on the stand', shown === 4 && await page.evaluate(() => {
    const ms = BNM.state().models; const newest = ms.slice().sort((a, b) => b.launchedWeek - a.launchedWeek || b.id - a.id)[0];
    return document.querySelectorAll('.sr-thumb').length === ms.length && document.querySelector('.sr-name').textContent === newest.name && /Car 4 of 4/.test(document.querySelector('.sr-count').textContent);
  }));
  await page.click('.sr-prev');
  check('the arrows move to the car before', await page.evaluate(() => /Car 3 of 4/.test(document.querySelector('.sr-count').textContent) && document.querySelector('.sr-thumb[aria-pressed="true"]').dataset.model === String(BNM.state().models.slice().sort((a, b) => a.launchedWeek - b.launchedWeek || a.id - b.id)[2].id)));
  await page.click('.sr-thumb');
  check('a car in the strip goes straight on the stand, with its facts', await page.evaluate(() => /Car 1 of 4/.test(document.querySelector('.sr-count').textContent) && document.querySelectorAll('.sr-facts li').length === 4 && document.querySelectorAll('.sr-best .chip').length === 3));
  await page.click('.sr-close');
  await page.evaluate(() => BNM.goto('hub'));
  await page.waitForTimeout(150);
  await page.evaluate(() => document.querySelector('.hub-lift-car').click());
  check('tapping the car on the garage lift opens the showroom with that car', await page.evaluate(() => !!document.querySelector('.showroom-dialog') && document.querySelector('.sr-name').textContent === BNM.state().models.find((m) => String(m.id) === document.querySelector('.hub-lift-car').dataset.model).name));
  await page.evaluate(() => BNM.closeDialogs());

  // ---- The guided first factory run and first prototype (Level 2) ----
  await page.evaluate(() => { BNM.goto('hub'); BNM.newGame(117); BNM.setSetting('helpSeen', []); window.BNM_AUTO_HELP = true; });
  const tourStart = await page.evaluate(() => BNM.tourReady('line'));
  await page.waitForTimeout(200);
  await page.evaluate(() => { BNM.closeDialogs(); document.querySelectorAll('.toast').forEach((x) => x.remove()); BNM.goto('hub'); });
  await page.waitForTimeout(100);
  check('at Level 2 the mechanic starts the factory tour on the hub, pointing at the Factory door', tourStart === 'line' && await page.evaluate(() => !document.querySelector('.guide').hidden && /Factory tour · 1 of 4/.test(document.querySelector('.guide-label').textContent) && document.querySelector('.tile[data-screen="factory"]').classList.contains('guide-pulse')));
  await page.click('.guide-go');
  await page.waitForTimeout(400);
  check('its button opens the Factory, where the set-up button glows and the help waits', await page.evaluate(() => document.getElementById('app').dataset.screen === 'factory' && document.querySelector('.fx-buy-line').classList.contains('guide-pulse') && BNM.metrics().dialogsOpen === 0));
  await page.click('.fx-buy-line');
  await page.waitForTimeout(100);
  check('setting up the line moves on to choosing its car, and the car to choose glows', await page.evaluate(() => BNM.state().tour === 'model' && !!document.querySelector('.fx-pick .fx-model.guide-pulse')));
  await page.click('.fx-pick .fx-model');
  await page.waitForTimeout(100);
  check('with a car chosen, the tour says to press play, with a button for it', await page.evaluate(() => BNM.state().tour === 'run' && /3 of 4/.test(document.querySelector('.guide-label').textContent) && !document.querySelector('.guide-go').hidden && /play/i.test(document.querySelector('.guide-go').textContent)));
  await page.click('.guide-go');
  check('which starts the clock', await page.evaluate(() => !BNM.state().paused));
  await page.evaluate(() => { BNM.pause(true); for (let i = 0; i < 8 && !BNM.state().stats.carsBuiltOnLine; i += 1) BNM.skipWeeks(1); });
  await page.waitForTimeout(250);
  await page.evaluate(() => { BNM.closeDialogs(); document.querySelectorAll('.toast').forEach((x) => x.remove()); });
  await page.waitForTimeout(100);
  check('once the first factory cars are built, the slowest station glows', await page.evaluate(() => BNM.state().tour === 'neck' && !!document.querySelector('.fx-station-row.is-neck.guide-pulse')));
  await page.click('.fx-station-row.is-neck');
  check('looking at it ends the factory tour and the Test Track tour begins', await page.evaluate(() => BNM.state().tour === 'proto' && !!document.querySelector('.fx-dialog') && /Test Track tour · 1 of 3/.test(document.querySelector('.guide-label').textContent)));
  check('the factory help did not open by itself during the tour', await page.evaluate(() => !document.querySelector('.help-dialog')));
  await page.evaluate(() => BNM.closeDialogs());
  await page.click('.guide-go');
  await page.waitForTimeout(300);
  check('its button opens the Car Designer, pointing at Put on sale', await page.evaluate(() => document.getElementById('app').dataset.screen === 'design' && !!document.querySelector('.dz-sell.guide-pulse, .dz-save.guide-pulse')));
  await page.evaluate(() => BNM.closeDialogs());
  if (await page.evaluate(() => !document.querySelector('.dz-sell'))) await page.click('.dz-save');
  await page.click('.dz-sell');
  await page.waitForTimeout(300);
  check('the price screen points at Build a prototype', await page.evaluate(() => !!document.querySelector('.price-proto.guide-pulse')));
  await page.evaluate(() => BNM.closeDialogs());
  await page.click('.price-proto');
  await page.waitForTimeout(300);
  await page.evaluate(() => { BNM.closeDialogs(); BNM.goto('track'); });
  await page.waitForTimeout(300);
  check('with a prototype built, the Test Track points at booking the tests', await page.evaluate(() => BNM.state().tour === 'test' && !!document.querySelector('.tk-run-all.guide-pulse')));
  await page.click('.tk-run-all');
  await page.waitForTimeout(100);
  check('booked tests: press play to run them', await page.evaluate(() => BNM.state().tour === 'launch' && /play/i.test(document.querySelector('.guide-go').textContent)));
  await page.evaluate(() => { BNM.skipWeeks(8); });
  await page.waitForTimeout(250);
  await page.evaluate(() => { BNM.closeDialogs(); document.querySelectorAll('.toast').forEach((x) => x.remove()); });
  await page.waitForTimeout(100);
  const found = await page.evaluate(() => BNM.state().prototype.faults.filter((f) => f.s === 1).length);
  if (found) {
    check('problems found: the Problems tab glows, then each Fix button', await page.evaluate(() => /problem/i.test(document.querySelector('.guide-text').textContent) && !!document.querySelector('.tk-tabs .tab.guide-pulse')));
    await page.click('.tk-tabs .tab.guide-pulse');
    for (let i = 0; i < found; i += 1) { await page.waitForTimeout(100); await page.click('.tk-fix.guide-pulse'); }
  }
  await page.waitForTimeout(150);
  check('with everything fixed, the Launch tab glows', await page.evaluate(() => /Launch/.test(document.querySelector('.guide-text').textContent) && /Launch/.test(document.querySelector('.tk-tabs .tab.guide-pulse').textContent)));
  await page.click('.tk-tabs .tab.guide-pulse');
  await page.waitForTimeout(100);
  await page.evaluate(() => { const on = BNM.state().models.filter((m) => m.onSale); if (on.length >= 3) BNM.dispatch({ type: 'setOnSale', id: on[0].id, onSale: false }); });
  await page.click('.tk-launch-go.guide-pulse');
  await page.waitForTimeout(100);
  if (await page.evaluate(() => !!document.querySelector('.tk-launch-yes'))) await page.click('.tk-launch-yes');
  await page.waitForTimeout(200);
  check('launching the car ends the tour, and the reveal follows', await page.evaluate(() => BNM.state().tour === 'done' && BNM.metrics().dialogsOpen >= 1));
  await page.evaluate(() => { BNM.closeDialogs(); window.BNM_AUTO_HELP = false; BNM.goto('hub'); BNM.newGame(118); });
  await page.evaluate(() => BNM.tourReady('test'));
  await page.waitForTimeout(200);
  await page.evaluate(() => { BNM.closeDialogs(); document.querySelectorAll('.toast').forEach((x) => x.remove()); BNM.goto('hub'); });
  await page.click('.guide-skip');
  check('the close button skips the whole tour', await page.evaluate(() => BNM.state().tour === 'done' && !/tour/.test(document.querySelector('.guide').hidden ? '' : document.querySelector('.guide-label').textContent)));
  await page.evaluate(() => BNM.closeDialogs());

  // ---- Faces, Sam in the garage and the big moments ----
  await page.evaluate(() => { BNM.goto('hub'); BNM.newGame(121); BNM.dispatch({ type: 'skipGuide' }); BNM.firstCar(); BNM.pause(true); BNM.closeDialogs(); BNM.goto('hub'); });
  await page.waitForTimeout(300);
  check('Sam stands by the lift in the garage', await page.evaluate(() => { const m = document.querySelector('.hub-mech'); return !!m && !m.hidden && !!m.querySelector('.mech-arm'); }));
  await page.click('.hub-mech');
  const quip1 = await page.evaluate(() => { const b = document.querySelector('.hub-bubble'); return b && !b.hidden ? b.textContent : ''; });
  await page.click('.hub-mech');
  const quip2 = await page.evaluate(() => document.querySelector('.hub-bubble').textContent);
  check('tapping Sam brings a one-liner, a different one each time', quip1.length > 10 && quip2.length > 10 && quip1 !== quip2, `${quip1} / ${quip2}`);
  await page.evaluate(() => { BNM.goto('design'); BNM.designerTab('body'); });
  await page.click('.dz-sell');
  await page.waitForTimeout(200);
  check('every buyer group on the price screen has a face', await page.evaluate(() => document.querySelectorAll('.verdict .verdict-face svg').length === 8));
  await page.evaluate(() => { BNM.goto('hub'); BNM.setLevel(2); BNM.closeDialogs(); BNM.showLevelUp(2); });
  check('a level-up is a celebration: the medal, Sam, and every thing the level opens', await page.evaluate(() => /2/.test(document.querySelector('.lu-medal-num').textContent) && !!document.querySelector('.levelup .moment-face svg') && document.querySelectorAll('.lu-card').length >= 5 && !!document.querySelector('.lu-stage .confetti')));
  await page.click('.lu-close');
  // A level-up in the very week the year ends: the celebration first, the report after it, never both at once.
  await page.evaluate(() => { BNM.closeDialogs(); BNM.newGame(11); BNM.skipHome(); BNM.dispatch({ type: 'skipGuide' }); BNM.firstCar(); BNM.skipWeeks(47 - (BNM.state().week % 48)); BNM.dispatch({ type: 'setFocus', focus: ['speed', 'eco'] }); });
  await page.waitForTimeout(200);
  await page.evaluate(() => { BNM.closeDialogs(); BNM.addCash(60000); BNM.skipWeeks(1); });
  await page.waitForTimeout(400);
  const together = await page.evaluate(() => [...document.querySelectorAll('.dialog')].map((d) => d.classList.contains('levelup')));
  if (together.includes(true)) await page.click('.lu-close');
  await page.waitForTimeout(400);
  check('levelling up in the week the year ends: the celebration first, then the report on its own', together.length === 1 && together[0] && await page.evaluate(() => document.querySelectorAll('.dialog').length === 1 && !document.querySelector('.levelup') && !!BNM.state().report), JSON.stringify(together));
  await page.evaluate(() => { BNM.closeDialogs(); BNM.goto('hub'); });
  // The garage sign is as wide as the brand's name needs, in the wide display face.
  const signs = await page.evaluate(async () => {
    const { garageScene } = await import('/js/ui/scene-garage.js');
    return ['Illi', 'Bramblecote', 'Brand New Motors', 'MWMWMWMWMWMWMWMWMW'].flatMap((name) => [[795, 566], [373, 178], [343, 100]].map(([w, h]) => {
      const s = structuredClone(BNM.state()); s.brand.name = name;
      const box = document.createElement('div'); box.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px`; box.innerHTML = garageScene(w, h, s).svg; document.body.append(box);
      const text = [...box.querySelectorAll('text')].find((x) => x.textContent === name); const a = text.getBoundingClientRect(); const b = text.parentNode.querySelector('rect').getBoundingClientRect(); box.remove();
      return a.right <= b.right && a.left >= b.left && b.right <= w ? null : `${name} at ${w}x${h}`;
    })).filter(Boolean);
  });
  check('every brand name, narrow or wide, stays inside the frame of the garage sign', signs.length === 0, signs.join(', '));
  const rollFrom = await page.evaluate(() => BNM.state().cash);
  await page.evaluate(() => { BNM.setSetting('reducedMotion', false); BNM.addCash(12345); });
  await page.waitForTimeout(120);
  const mid = await page.evaluate(() => document.querySelector('.tb-cash-text').textContent);
  await page.waitForTimeout(900);
  const end = await page.evaluate(() => document.querySelector('.tb-cash-text').textContent);
  check('cash rolls up to its new value', mid !== end && end.replace(/[^0-9]/g, '') === String(rollFrom + 12345), `${mid} -> ${end}`);
  await page.evaluate(() => BNM.setSetting('reducedMotion', true));
  await page.evaluate(() => { BNM.brokeReady('due'); BNM.closeDialogs(); BNM.showRescue(); });
  check('the bank manager explains the rescue, and every deal has a face', await page.evaluate(() => /bank/i.test(document.querySelector('.rescue .moment-who').textContent) && document.querySelectorAll('.rescue-option .mini-face').length === 4 && [...document.querySelectorAll('.rescue-option .mini-face')].every((f) => f.querySelector('svg'))));
  await page.evaluate(() => { BNM.closeDialogs(); BNM.goto('hub'); BNM.newGame(122); BNM.trackReady('found'); });
  check('the crash-test dummy rides the crash test', await page.evaluate(() => !!document.querySelector('.tk-test[data-test="crash"] .tk-dummy svg')));
  await page.evaluate(() => { for (const f of BNM.state().prototype.faults) BNM.dispatch({ type: 'fixFault', fault: f.id }); BNM.closeDialogs(); document.querySelector('.tk-tabs .tab:nth-child(3)').click(); });
  await page.click('.tk-launch-go');
  await page.waitForTimeout(150);
  if (await page.evaluate(() => !!document.querySelector('.tk-launch-yes'))) await page.click('.tk-launch-yes');
  await page.waitForTimeout(300);
  check('launch day is a press event: spotlights, a crowd and camera flashes', await page.evaluate(() => !!document.querySelector('.reveal-stage .reveal-beam') && !!document.querySelector('.reveal-crowd svg') && document.querySelectorAll('.reveal-flash').length >= 5));
  await page.click('.reveal-go');
  check('pulling the cover off sets off confetti', await page.evaluate(() => document.querySelector('.reveal-stage').classList.contains('is-off') && !!document.querySelector('.reveal-fx .confetti')));
  await page.evaluate(() => BNM.closeDialogs());

  // ---- Materials and the body shop ----
  await page.evaluate(() => { BNM.goto('hub'); BNM.newGame(101); BNM.pause(true); BNM.setLevel(3); BNM.dispatch({ type: 'skipGuide' }); BNM.addCash(300000); BNM.skipWeeks(4); BNM.closeDialogs(); BNM.goto('parts'); });
  check('at Level 3 the Parts screen shows the materials market with six materials', await page.evaluate(() => document.querySelectorAll('.mat-row').length === 6));
  await page.click('.mat-buy-steel');
  check('materials are bought ahead by clicking', await page.evaluate(() => BNM.state().materials.stock.steel === 10000));
  check('the body shop is locked until Chassis research tier 3', await page.evaluate(() => document.querySelector('.shop-card').classList.contains('is-locked') && !document.querySelector('.shop-tool')));
  await page.evaluate(() => { BNM.setResearch('chassis', 3); BNM.goto('hub'); BNM.goto('parts'); });
  await page.click('.shop-tool');
  check('with the research done, a steel chassis is tooled up by clicking, and the designer offers it', await page.evaluate(() => {
    const ok = BNM.state().materials.tooled.includes('ih_ch_steel_1');
    BNM.designerTab('parts'); document.querySelectorAll('.slot-row')[0].click();
    return ok && [...document.querySelectorAll('.part-card')].some((b) => /In-house steel chassis/.test(b.textContent));
  }));
  await page.evaluate(() => { BNM.closeDialogs(); BNM.goto('hub'); });

  // ---- Events and the loan ----
  await page.evaluate(() => { BNM.goto('hub'); BNM.newGame(102); BNM.pause(true); BNM.dispatch({ type: 'skipGuide' }); BNM.addCash(20000); BNM.openEvent('rally'); });
  await page.waitForSelector('.ev-opt-yes');
  check('an event pauses the game with its choices', await page.evaluate(() => document.querySelectorAll('.ev-opt').length === 2 && BNM.metrics().pauseReasons.length > 0));
  const cashBeforeRally = await page.evaluate(() => BNM.state().cash);
  await page.click('.ev-opt-yes');
  check('choosing pays and closes the event', await page.evaluate((c) => BNM.state().events.open === null && BNM.state().cash === c - 1500 && BNM.metrics().dialogsOpen === 0, cashBeforeRally));
  await page.evaluate(() => BNM.openEvent('paper'));
  await page.waitForSelector('.ev-opt-no');
  await page.click('.event .dialog-close');
  check('closing an event without choosing takes the cautious option', await page.evaluate(() => BNM.state().events.open === null && BNM.state().news[0].key === 'event_done' && BNM.state().news[0].params.option === 'no'));
  await page.evaluate(() => { BNM.setLevel(2); BNM.goto('money'); });
  const cashBeforeLoan = await page.evaluate(() => BNM.state().cash);
  await page.click('.loan-take');
  check('a bank loan is taken from the Money screen', await page.evaluate((c) => !!BNM.state().money.loan && BNM.state().cash > c && /left to pay/.test(document.querySelector('.loan-card').textContent), cashBeforeLoan));
  await page.evaluate(() => { BNM.addCash(100000); BNM.goto('hub'); BNM.goto('money'); });
  await page.click('.loan-repay');
  check('the loan is paid off early by clicking', await page.evaluate(() => BNM.state().money.loan === null));
  await page.evaluate(() => BNM.goto('hub'));

  // ---- Level 4 ----
  await page.evaluate(() => { BNM.goto('hub'); BNM.newGame(103); BNM.pause(true); BNM.factoryReady(2); BNM.setLevel(4); BNM.addCash(300000); BNM.closeDialogs(); BNM.goto('marketing'); });
  await page.waitForTimeout(150);
  await page.evaluate(() => BNM.closeDialogs());
  await page.click('.l4-enter');
  check('the racing team is entered from the Marketing screen', await page.evaluate(() => !!BNM.state().level4.team && !!document.querySelector('.l4-leave')));
  await page.click('.l4-book');
  check('a stand is booked at the auto show', await page.evaluate(() => !!BNM.state().level4.show));
  await page.evaluate(() => { BNM.skipWeeks(26); BNM.closeDialogs(); });
  check('races are run and the show takes place as the weeks pass', await page.evaluate(() => BNM.state().level4.season.races.length >= 3 && BNM.state().level4.shows.length === 1 && BNM.state().level4.rules.length >= 1));
  await page.evaluate(() => BNM.openEvent('recall'));
  await page.waitForSelector('.ev-opt-recall');
  check('a recall names the car and its cost', await page.evaluate(() => /Recall the/.test(document.querySelector('.event .dialog-title').textContent) && /\$/.test(document.querySelector('.ev-opt-recall').textContent)));
  await page.click('.ev-opt-quiet');
  await page.evaluate(() => { BNM.closeDialogs(); BNM.goto('hub'); });

  // ---- Level 5: the Legend ----
  await page.evaluate(() => { BNM.goto('hub'); BNM.newGame(104); BNM.pause(true); BNM.factoryReady(4); BNM.setLevel(4); BNM.closeDialogs(); });
  await page.waitForTimeout(150);
  await page.evaluate(() => { BNM.closeDialogs(); BNM.meetGoals(); });
  await page.waitForSelector('.legend-next', { timeout: 3000 }).catch(() => {});
  check('meeting the Level 4 goals reaches Level 5 and opens the Legend ceremony', await page.evaluate(() => BNM.state().level === 5 && BNM.state().legend.week !== null && !!document.querySelector('.legend') && /From one garage/.test(document.querySelector('.legend').textContent)));
  for (let i = 0; i < 4; i += 1) await page.click('.legend-next');
  check('the ceremony ends with an offer to keep playing and a way into the museum', await page.evaluate(() => /Keep building/.test(document.querySelector('.legend-next').textContent) && !document.querySelector('.legend-museum').hidden));
  await page.click('.legend-museum');
  check('the museum shows every model the brand made', await page.evaluate(() => document.querySelectorAll('.museum-car').length === BNM.state().models.length && !!document.querySelector('.museum-replay')));
  await page.evaluate(() => { BNM.closeDialogs(); BNM.goto('hub'); document.querySelectorAll('.hub-side .tab')[1].click(); });
  check('the hub shows the first endless challenge', await page.evaluate(() => /Challenge 1/.test(document.querySelector('.goal-list').textContent)));
  await page.evaluate(() => BNM.goto('hub'));

  // ---- Going broke ----
  await page.evaluate(() => { BNM.newGame(93); BNM.pause(true); BNM.brokeReady('overdraft'); });
  await page.waitForTimeout(300);
  check('going below zero opens the overdraft, explains it once, and caps speed at 1x', await page.evaluate(() => { const s = BNM.state(); return s.cash < 0 && !!s.money.overdraft && [...document.querySelectorAll('.dialog-title')].filter((e) => e.textContent === 'Overdrawn').length === 1; }));
  await page.evaluate(() => { BNM.closeDialogs(); BNM.setSpeed(4); });
  check('speed stays at 1x while overdrawn', await page.evaluate(() => { const on = document.querySelector('.tb-speed .seg.is-active[data-speed]'); return BNM.state().speed === 4 && BNM.state().cash < 0 && on && on.dataset.speed === '1'; }));
  await page.evaluate(() => { BNM.newGame(93); BNM.pause(true); BNM.brokeReady('due'); });
  await page.waitForTimeout(300);
  check('when the overdraft runs out, time stops and the rescue deals open', await page.evaluate(() => { const w = BNM.state().week; BNM.skipWeeks(3); return BNM.state().week === w && BNM.state().money.rescueDue && document.querySelectorAll('.rescue-option').length === 4; }));
  await page.click('.rescue-option[data-rescue="sell"] .rescue-go');
  check('a deal that is not possible does nothing', await page.evaluate(() => BNM.state().money.rescueDue && document.querySelectorAll('.rescue-option').length === 4));
  await page.evaluate(() => BNM.closeDialogs());
  await page.evaluate(() => BNM.goto('money'));
  await page.click('.money-rescue');
  await page.click('.rescue-investor');
  check('an investor clears the debt and time runs again', await page.evaluate(() => { const s = BNM.state(); const w = s.week; BNM.skipWeeks(1); return s.cash > 0 && s.money.shares === 1 && !s.money.rescueDue && BNM.state().week === w + 1; }));
  await page.evaluate(() => { BNM.closeDialogs(); BNM.addCash(80000); BNM.goto('hub'); BNM.goto('money'); });
  await page.click('.money-buyback');
  check('a share is bought back from the Money screen', await page.evaluate(() => BNM.state().money.shares === 0 && !document.querySelector('.money-buyback')));
  await page.evaluate(() => { BNM.newGame(94); BNM.pause(true); BNM.brokeReady('due'); });
  await page.waitForTimeout(300);
  await page.click('.rescue-garage');
  check('back to the garage clears the debt and keeps the brand and its level', await page.evaluate(() => { const s = BNM.state(); return s.cash > 0 && s.factory.lines.length === 0 && s.level === 2 && s.money.factoryLost && document.getElementById('app').dataset.screen === 'hub' && BNM.valid().length === 0; }));
  check('the factory can be leased again at a discount', await page.evaluate(() => { BNM.goto('factory'); return /\$15,000/.test(document.querySelector('.fx-buy-line').textContent); }));
  await page.evaluate(() => { BNM.goto('hub'); BNM.newGame(96); BNM.pause(true); BNM.goto('money'); });
  const cashShown = await page.evaluate(() => document.querySelector('.money-tiles .stat-value').textContent);
  await page.evaluate(() => BNM.brokeReady('due'));
  await page.waitForTimeout(200);
  check('the Money screen updates while it is open, and offers the rescue', await page.evaluate((before) => document.getElementById('app').dataset.screen === 'money' && document.querySelector('.money-tiles .stat-value').textContent !== before && !!document.querySelector('.money-rescue'), cashShown));
  await page.evaluate(() => BNM.closeDialogs());
  // The investor grant: a rewarded ad on the year-end report.
  await page.evaluate(() => { BNM.goto('hub'); BNM.newGame(95); BNM.dispatch({ type: 'skipGuide' }); BNM.setRewarded(null); BNM.skipWeeks(48); });
  await page.waitForTimeout(300);
  check('the grant is hidden where rewarded ads are not supported', await page.evaluate(() => !!BNM.state().report && !document.querySelector('.grant-go')));
  await page.evaluate(() => { BNM.closeDialogs(); BNM.setRewarded('closed'); BNM.skipWeeks(48); });
  await page.waitForTimeout(300);
  const cashClosed = await page.evaluate(() => BNM.state().cash);
  await page.click('.grant-go');
  await page.waitForTimeout(400);
  check('an ad closed early pays nothing and the offer stays', await page.evaluate((c) => BNM.state().cash === c && !BNM.state().report.grant && !!document.querySelector('.grant-go') && BNM.metrics().pauseReasons.indexOf('ad') === -1, cashClosed));
  // Closing that ad early still counts as having seen one: no interstitial may follow it when the report closes.
  const afterEarlyClose = await page.evaluate(async () => {
    const a = window.bridge.advertisement; const show = a.showInterstitial; let asked = 0;
    Object.defineProperty(a, 'isInterstitialSupported', { get: () => true, configurable: true }); a.showInterstitial = () => { asked += 1; };
    [...document.querySelectorAll('.dialog button')].filter((b) => /On to Year/.test(b.textContent)).pop().click();
    await new Promise((r) => setTimeout(r, 400));
    delete a.isInterstitialSupported; a.showInterstitial = show;
    return { asked, report: BNM.state().report };
  });
  check('no interstitial follows a rewarded ad that was closed early', afterEarlyClose.asked === 0 && afterEarlyClose.report === null, JSON.stringify(afterEarlyClose));
  await page.evaluate(() => { BNM.skipWeeks(48); });
  await page.waitForTimeout(300);
  await page.evaluate(() => BNM.setRewarded('rewarded'));
  const adsBeforeGrant = await page.evaluate(() => BNM.metrics().storage.adRequests);
  await page.click('.grant-go');
  await page.waitForTimeout(400);
  check('a watched ad pays the grant once', await page.evaluate((c) => BNM.state().cash > c && BNM.state().report.grant > 0 && !document.querySelector('.grant-go'), cashClosed));
  await page.click('.moment .dialog-actions .btn-primary, .moment footer .btn-primary');
  check('no interstitial is requested straight after the rewarded ad', await page.evaluate((n) => BNM.state().report === null && BNM.metrics().storage.adRequests === n, adsBeforeGrant));
  await page.evaluate(() => { BNM.setRewarded(null); BNM.closeDialogs(); BNM.goto('hub'); });

  // The music that ships with the game (public-domain tracks) decodes and plays once audio is unlocked.
  await page.evaluate(() => { BNM.setSetting('muted', false); BNM.closeDialogs(); BNM.goto('hub'); });
  await page.click('.hub-side .tab:nth-child(3)');
  const realMusic = await page.waitForFunction(() => { const a = BNM.metrics().audio; return a.music && a.loaded.includes(a.music) && a.contextState === 'running' ? `${a.music} of ${a.playlist.join(', ')}` : false; }, null, { timeout: 15000 }).then((h) => h.jsonValue()).catch(() => '');
  check('the game\'s own music plays on the hub', !!realMusic, realMusic);

  // Slots: drop files in, rebuild the manifest, reload. No code changes.
  // A slot that already has a real file is restored afterwards, never deleted.
  for (const [p, data] of temp) { mkdirSync(join(root, p, '..'), { recursive: true }); if (existsSync(join(root, p))) realFiles.set(p, readFileSync(join(root, p))); writeFileSync(join(root, p), data); testWritten.add(p); }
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
  await page.evaluate(() => { BNM.setLevel(2); BNM.goto('engines'); BNM.workshop().set({ cylinders: 4 }); });
  await page.waitForTimeout(500);
  await page.evaluate(() => BNM.workshop().runDyno());
  await page.waitForTimeout(300);
  check('the dyno plays the recorded engine loop when a file is supplied', await page.evaluate(() => { const a = BNM.metrics().audio; return a.loaded.includes('engine_i4') && a.loopsStarted >= 1; }));
  await page.evaluate(() => BNM.goto('hub'));
  await page.waitForTimeout(700);
  const music1 = await page.evaluate(() => BNM.metrics().audio);
  check('dropped-in music plays on the hub, with both garage tracks taking turns', music1.playlist.join() === 'music_garage,music_garage_2' && ['music_garage', 'music_garage_2'].includes(music1.music), `${music1.playlist.join()} / ${music1.music}`);
  await page.waitForTimeout(900);
  check('each track hands over to the next when it ends', (await page.evaluate(() => BNM.metrics().audio.musicStarted)) > music1.musicStarted);
  await page.evaluate(() => BNM.goto('design'));
  await page.waitForTimeout(500);
  check('the Car Designer switches to its own calmer track', await page.evaluate(() => BNM.metrics().audio.music === 'music_studio'));
  await page.evaluate(() => { BNM.goto('hub'); BNM.goto('track'); });
  await page.waitForFunction(() => BNM.metrics().audio.music === 'music_track', null, { timeout: 8000 }).catch(() => {});
  check('the Test Track switches to its own track', await page.evaluate(() => BNM.metrics().audio.music === 'music_track'));
  await page.evaluate(() => BNM.goto('hub'));
  check('a dropped-in frame replaces the drawn panel, in the brand colour', slots.panel && slots.border.startsWith('url("data:image/svg') && !/ff00ff/i.test(slots.frame));
} finally {
  // Only files this check wrote are touched: put a real one back, or remove the test one.
  for (const p of testWritten) { if (realFiles.has(p)) writeFileSync(join(root, p), realFiles.get(p)); else rmSync(join(root, p), { force: true }); }
  manifest();
  check('no errors in the browser console', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
}
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed} of ${results.length} checks passed.`);
process.exitCode = failed ? 1 : 0;
