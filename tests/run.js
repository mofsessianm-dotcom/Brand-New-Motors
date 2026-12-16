// Runs the simulation and the save format without a browser.  npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

import { BALANCE as B } from '../js/data/balance.js';
import { GAME_TITLE, STRINGS, t } from '../js/data/strings.js';
import { BRAND_NAMES, NAME_MAX, SLOGAN_MAX } from '../js/data/names.js';
import { FOCUS_AREAS } from '../js/data/focus.js';
import { BUYER_GROUPS } from '../js/data/buyers.js';
import { LOGO_SHAPES, LOGO_EMBLEMS, ALL_EMBLEMS, LOGO_ACCENTS } from '../js/data/logo-parts.js';
import { randomLogo, validateLogo, makeLayer } from '../js/sim/logo.js';
import { checkText } from '../js/sim/text-filter.js';
import { allGeneratedNames, suggestName, suggestSlogan } from '../js/sim/names.js';
import { overallAwareness, overallReputation, overallIdentity } from '../js/sim/meters.js';
import { renderLogo } from '../js/ui/logo.js';
import { SHAPE_PATHS, EMBLEM_ART, accentArt } from '../js/ui/logo-art.js';
import { REAL_MAKERS } from '../js/data/makers.js';
import { GOALS, STAT_KEYS, FLAG_KEYS } from '../js/data/goals.js';
import { FLAVOUR_NEWS } from '../js/data/news.js';
import { SCREENS } from '../js/data/screens.js';
import { AUDIO_SLOTS } from '../js/data/audio-slots.js';
import { PALETTE, contrast, paletteHex } from '../js/data/palette.js';
import { createNewGame, validateState, dateOf, GAME_VERSION } from '../js/sim/state.js';
import { reduce, effectiveSpeed, rebrandCost, focusChange } from '../js/sim/reduce.js';
import { goalsForLevel } from '../js/sim/goals.js';
import { wrap, unwrap, readGame, readSettings, writeGame, writeSettings, DEFAULT_SETTINGS } from '../js/core/save-format.js';

// A save exactly as version 1 of the game wrote it, to prove old saves still load.
const V1_SAVE = '{"v":1,"data":{"seed":7,"rng":-1640531506,"week":3,"level":1,"cash":5000,"speed":2,"paused":false,"brand":{"name":"Tarnbrook","badge":{"shape":"hexagon","emblem":"ring"},"colours":["green","yellow"],"slogan":"","focus":[]},"stats":{"carsSold":0,"carsBuiltOnLine":0,"bestReview":0,"reputation":0,"carsSoldHighlands":0,"modelsOnSale":0,"regionsSoldIn":0,"bestEcoReview":0},"flags":{"brandIdentity":false,"ownEngineFitted":false,"inHouseBodyOrChassis":false,"rankedTopThree":false,"motorsportSeasonWon":false,"rankedFirst":false},"goalsDone":{},"news":[{"id":1,"week":0,"kind":"info","key":"welcome","params":{"brand":"Tarnbrook"}}],"newsSeq":1,"nextFlavourWeek":9,"history":[]}}';
import { formatMoney, formatDate, formatSpeed, formatFuelUse } from '../js/core/format.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => readFileSync(join(root, p), 'utf8');

function run(seed, weeks) {
  let s = createNewGame(seed);
  for (let i = 0; i < weeks; i += 1) s = reduce(s, { type: 'tick' });
  return s;
}

test('a new game ticks 480 weeks and stays valid', () => {
  let s = createNewGame(12345);
  assert.deepEqual(validateState(s), []);
  for (let i = 0; i < 480; i += 1) {
    s = reduce(s, { type: 'tick' });
    const problems = validateState(s);
    assert.deepEqual(problems, [], `invalid at week ${s.week}: ${problems}`);
  }
  assert.equal(s.week, 480);
  assert.deepEqual(dateOf(s.week), { year: 11, month: 1, week: 1 });
  assert.equal(s.history.length, 10);
  assert.ok(s.news.length <= B.newsMax);
});

test('the same seed gives the same result, a different seed does not', () => {
  const a = run(777, 480);
  const b = run(777, 480);
  assert.deepEqual(a, b);
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  const names = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((seed) => createNewGame(seed).brand.name));
  assert.ok(names.size > 1, 'different seeds should give different brands');
  assert.notEqual(JSON.stringify(run(778, 480).news), JSON.stringify(a.news));
});

test('reduce never changes the state it is given', () => {
  const s = createNewGame(5);
  const before = JSON.stringify(s);
  reduce(s, { type: 'tick' });
  reduce(s, { type: 'debugAddCash', amount: 500 });
  reduce(s, { type: 'debugSetLevel', level: 3 });
  assert.equal(JSON.stringify(s), before);
  assert.equal(reduce(s, { type: 'nonsense' }), s);
});

test('speed rules: 4x needs Level 2, negative cash caps at 1x', () => {
  let s = createNewGame(9);
  assert.equal(reduce(s, { type: 'setSpeed', speed: 4 }), s);
  s = reduce(s, { type: 'setSpeed', speed: 2 });
  assert.equal(s.speed, 2);
  s = reduce(s, { type: 'debugSetLevel', level: 2 });
  s = reduce(s, { type: 'setSpeed', speed: 4 });
  assert.equal(effectiveSpeed(s), 4);
  s = reduce(s, { type: 'debugAddCash', amount: -1e6 });
  assert.equal(effectiveSpeed(s), 1);
  s = reduce(s, { type: 'debugSetLevel', level: 1 });
  assert.equal(s.speed, 1);
});

test('goals tick off from state and a finished level levels up', () => {
  let s = createNewGame(3);
  s = reduce(s, { type: 'debugAddCash', amount: B.factoryDeposit });
  assert.ok('factory_deposit' in s.goalsDone);
  assert.equal(s.level, 1);
  s = { ...s, stats: { ...s.stats, carsSold: 12 }, flags: { ...s.flags, brandIdentity: true } };
  s = reduce(s, { type: 'tick' });
  assert.equal(s.level, 2);
  assert.equal(goalsForLevel(1).every((g) => g.id in s.goalsDone), true);
  assert.deepEqual(validateState(s), []);
});

test('a 40-year game fits the save budget, snapshot included', () => {
  const s = run(42, 1920);
  const bytes = Buffer.byteLength(writeGame(s)) * 2 + Buffer.byteLength(writeSettings(DEFAULT_SETTINGS));
  assert.ok(bytes < B.saveBudgetBytes, `save is ${bytes} bytes`);
});

test('saves round-trip, migrate, and bad data means a new player', () => {
  const s = run(8, 100);
  assert.deepEqual(readGame(writeGame(s)), s);
  assert.deepEqual(readGame(JSON.parse(writeGame(s))), s, 'already-parsed values are accepted');
  const old = readGame(V1_SAVE);
  assert.ok(old, 'a version 1 save still loads');
  assert.equal(old.brand.name, 'Tarnbrook');
  assert.equal(old.week, 3);
  assert.deepEqual(old.brand.logo.layers.map((l) => l.art), ['hexagon', 'ring']);
  assert.equal('badge' in old.brand, false);
  assert.deepEqual(validateState(old), []);
  for (const bad of [null, undefined, '', 'not json', '{"v":1}', '{"v":99,"data":{}}', 42, '[]', wrap(GAME_VERSION, { week: 'x' })]) {
    assert.equal(readGame(bad), null);
  }
  const migrations = { 0: (d) => ({ ...d, b: 2 }), 1: (d) => ({ ...d, c: d.a + d.b }) };
  assert.deepEqual(unwrap(wrap(0, { a: 1 }), 2, migrations), { a: 1, b: 2, c: 3 });
  assert.equal(unwrap(wrap(0, { a: 1 }), 2, {}), null, 'a missing migration step is not guessed');
  assert.deepEqual(readSettings('garbage'), DEFAULT_SETTINGS);
  assert.deepEqual(readSettings(writeSettings({ ...DEFAULT_SETTINGS, units: 'imperial', sound: 999 })),
    { ...DEFAULT_SETTINGS, units: 'imperial', sound: 100 });
});

test('content is complete and consistent', () => {
  for (const g of GOALS) {
    assert.equal(typeof STRINGS.goals[g.id], 'string', `goal text: ${g.id}`);
    assert.ok(g.flag ? FLAG_KEYS.includes(g.flag) : g.cash || g.meter || STAT_KEYS.includes(g.stat), `goal source: ${g.id}`);
  }
  for (const level of [1, 2, 3, 4]) assert.equal(goalsForLevel(level).length, 4);
  for (const key of Object.values(FLAVOUR_NEWS).flat()) assert.equal(typeof STRINGS.news[key], 'string', key);
  for (const sc of SCREENS) assert.equal(typeof STRINGS.screens[sc.id].name, 'string', sc.id);
  assert.equal(new Set(AUDIO_SLOTS.map((a) => a.name)).size, AUDIO_SLOTS.length, 'audio slot names are unique');
  assert.equal(PALETTE.length, 24);
  assert.equal(t('news.year_begins', { year: 2 }), 'Year 2 begins.');
  assert.equal(t('no.such.key'), 'no.such.key');
});

test('starting brand names are short and contain no real car maker', () => {
  for (const name of BRAND_NAMES) {
    assert.ok(name.length <= NAME_MAX, name);
    const flat = name.toLowerCase().replace(/[^a-z]/g, '');
    for (const maker of REAL_MAKERS) {
      if (maker.length >= 4) assert.ok(!flat.includes(maker), `${name} contains ${maker}`);
      else assert.notEqual(flat, maker);
    }
  }
  for (let seed = 1; seed <= 200; seed += 1) {
    const [a, b] = createNewGame(seed).brand.colours.map(paletteHex);
    assert.ok(contrast(a, b) >= B.minContrastBadge, `seed ${seed}: badge colours too close`);
  }
});

test('every name and slogan the generators can make is allowed', () => {
  const names = allGeneratedNames();
  assert.ok(names.length > 400, `${names.length} names`);
  for (const name of names) assert.equal(checkText(name, { max: NAME_MAX }).ok, true, name);
  let rng = 99;
  for (let i = 0; i < 300; i += 1) {
    let name; let slogan;
    [name, rng] = suggestName(rng);
    [slogan, rng] = suggestSlogan(rng);
    assert.equal(checkText(name, { max: NAME_MAX }).ok, true, name);
    assert.equal(checkText(slogan, { max: SLOGAN_MAX }).ok, true, slogan);
  }
});

test('typed text: rude words and real car makers are blocked, ordinary words are not', () => {
  const name = (v) => checkText(v, { max: NAME_MAX });
  for (const ok of ['Northquill', 'Brass Classic', 'Titan Works', 'Shellby & Co', 'Oxford Motors', 'Minimal', "O'Neil-Vale", 'Seatown', 'Nova 2']) assert.equal(name(ok).ok, true, ok);
  for (const [bad, reason] of [['', 'empty'], ['   ', 'empty'], ['A very long brand name', 'long'], ['Emoji☺', 'chars'], ['<b>', 'chars'],
    ['Toyota', 'maker'], ['toy ota', 'maker'], ['My Ford', 'maker'], ['T0y0ta', 'maker'], ['SuperFerrari', 'maker'], ['B M W', 'maker'], ['Mini', 'maker'],
    ['Shit Cars', 'rude'], ['sh1t', 'rude'], ['Big Ass', 'rude'], ['F u c k', 'rude']]) {
    assert.equal(name(bad).reason, reason, `"${bad}"`);
  }
  assert.equal(name('  Two   Spaces ').text, 'Two Spaces');
  assert.equal(checkText('', { max: SLOGAN_MAX, allowEmpty: true }).ok, true);
});

test('logos: enough parts, every part draws, random logos are valid and repeatable', () => {
  assert.ok(LOGO_SHAPES.length >= 16, `${LOGO_SHAPES.length} shapes`);
  assert.ok(LOGO_EMBLEMS.length >= 40, `${LOGO_EMBLEMS.length} drawn emblems`);
  for (const s of LOGO_SHAPES) assert.equal(typeof SHAPE_PATHS[s.id], 'string', s.id);
  for (const e of LOGO_EMBLEMS) assert.ok(Array.isArray(EMBLEM_ART[e]) && EMBLEM_ART[e].length, e);
  for (const a of LOGO_ACCENTS) assert.ok(accentArt(a.id, 'shield').length, a.id);
  assert.equal(new Set(ALL_EMBLEMS).size, ALL_EMBLEMS.length);
  const seen = new Set();
  for (let seed = 1; seed <= 300; seed += 1) {
    const [logo, colours] = randomLogo(seed * 31, 'Northquill');
    assert.deepEqual(validateLogo(logo), [], `seed ${seed}`);
    assert.deepEqual(randomLogo(seed * 31, 'Northquill')[0], logo);
    seen.add(JSON.stringify(logo));
    for (const mode of ['full', 'mono', 'chrome']) {
      const svg = renderLogo(logo, { mode, colours: colours.map(paletteHex) });
      assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>') && !/NaN|undefined|null/.test(svg), `seed ${seed} ${mode}`);
    }
  }
  assert.ok(seen.size > 250, `only ${seen.size} different logos in 300`);
  assert.ok(validateLogo({ layers: [makeLayer('emblem', 'bolt')] }).length > 0, 'a logo needs a shape');
  assert.ok(validateLogo({ layers: [makeLayer('shape', 'shield'), makeLayer('emblem', 'nope')] }).length > 0);
  const five = [makeLayer('shape', 'shield'), makeLayer('emblem', 'bolt'), makeLayer('accent', 'ring'), makeLayer('accent', 'bars'), makeLayer('accent', 'inset')];
  assert.ok(validateLogo({ layers: five }).length > 0, 'at most two accents');
});

test('brand changes: free at Level 1, a fee and some Awareness after, bad input refused', () => {
  let s = createNewGame(11);
  assert.equal(rebrandCost(s), 0);
  const [logo, colours] = randomLogo(555, 'Nova');
  let n = reduce(s, { type: 'setBrand', brand: { name: '  Nova   Works ', slogan: 'Built for real life.', logo, colours } });
  assert.equal(n.brand.name, 'Nova Works');
  assert.equal(n.cash, s.cash);
  assert.deepEqual(validateState(n), []);
  for (const bad of [{ ...n.brand, name: 'Toyota' }, { ...n.brand, name: '' }, { ...n.brand, slogan: 'x'.repeat(41) },
    { ...n.brand, colours: ['red', 'red'] }, { ...n.brand, colours: ['red', 'nope'] }, { ...n.brand, logo: { layers: [] } },
    { ...n.brand, logo: { layers: [...logo.layers.slice(0, 2), makeLayer('text', '', { text: 'FORD', path: 'arc' })] } }]) {
    assert.equal(reduce(n, { type: 'setBrand', brand: bad }), n);
  }
  assert.equal(reduce(n, { type: 'setBrand', brand: n.brand }), n, 'no change, no cost');
  s = reduce(n, { type: 'debugSetLevel', level: 2 });
  assert.equal(rebrandCost(s), B.rebrandFee);
  const before = overallAwareness(s);
  const paid = reduce(s, { type: 'setBrand', brand: { ...s.brand, name: 'Nova Motors' } });
  assert.equal(paid.cash, s.cash - B.rebrandFee);
  assert.ok(Math.abs(overallAwareness(paid) - before * (1 - B.rebrandAwarenessLoss)) < 0.01);
  const broke = reduce(s, { type: 'debugAddCash', amount: -s.cash });
  assert.equal(reduce(broke, { type: 'setBrand', brand: { ...broke.brand, name: 'Nova Motors' } }), broke, 'cannot rebrand without the fee');
});

test('focus areas: locked until the first sale, free once, then one swap a year for a fee', () => {
  assert.equal(FOCUS_AREAS.length, 8);
  let s = createNewGame(12);
  assert.equal(focusChange(s, ['speed', 'eco']).reason, 'no_sale');
  assert.equal(reduce(s, { type: 'setFocus', focus: ['speed', 'eco'] }), s);
  s = reduce(s, { type: 'debugSetStat', key: 'carsSold', value: 1 });
  assert.equal(focusChange(s, ['speed', 'speed']).ok, false);
  s = reduce(s, { type: 'setFocus', focus: ['speed', 'eco'] });
  assert.deepEqual(s.brand.focus, ['speed', 'eco']);
  assert.equal(s.flags.brandIdentity, true);
  assert.ok('brand_identity' in s.goalsDone);
  assert.equal(focusChange(s, ['style', 'value']).reason, 'one_at_a_time');
  s = reduce(s, { type: 'debugAddCash', amount: -1000 });
  assert.equal(focusChange(s, ['speed', 'style']).reason, 'cash');
  s = reduce(s, { type: 'debugAddCash', amount: 20000 });
  s = { ...s, meters: { ...s.meters, identity: 40 } };
  const swapped = reduce(s, { type: 'setFocus', focus: ['speed', 'style'] });
  assert.deepEqual(swapped.brand.focus, ['speed', 'style']);
  assert.equal(swapped.cash, s.cash - B.focusSwapFee);
  assert.equal(overallIdentity(swapped), 20);
  assert.equal(focusChange(swapped, ['speed', 'value']).reason, 'too_soon');
  let later = swapped;
  for (let i = 0; i < B.focusSwapGapWeeks; i += 1) later = reduce(later, { type: 'tick' });
  assert.equal(focusChange(later, ['speed', 'value']).ok, true);
  assert.deepEqual(validateState(later), []);
});

test('brand meters start low and cover every buyer group', () => {
  const s = createNewGame(13);
  assert.equal(BUYER_GROUPS.length, 8);
  assert.equal(overallIdentity(s), B.startIdentity);
  assert.equal(overallAwareness(s), B.startAwareness);
  assert.equal(overallReputation(s), B.startReputation);
  assert.ok(overallAwareness(s) < 10 && overallReputation(s) < 20);
  for (const f of FOCUS_AREAS) assert.equal(typeof STRINGS.focus[f.id].text, 'string');
  for (const g of BUYER_GROUPS) assert.equal(typeof STRINGS.buyers[g], 'string');
});

test('numbers read well in both unit systems', () => {
  assert.equal(formatMoney(1234567), '$1,234,567');
  assert.equal(formatMoney(-50), '-$50');
  assert.equal(formatDate(0), 'Year 1, month 1, week 1');
  assert.equal(formatDate(53, true), 'Y2 M2 W2');
  assert.equal(formatSpeed(180, 'metric'), '180 km/h');
  assert.equal(formatSpeed(180, 'imperial'), '112 mph');
  assert.equal(formatFuelUse(6.5, 'metric'), '6.5 L/100 km');
  assert.equal(formatFuelUse(6.5, 'imperial'), '36 mpg');
});

test('the simulation never touches the browser', () => {
  const dir = join(root, 'js/sim');
  for (const f of readdirSync(dir)) {
    const src = readFileSync(join(dir, f), 'utf8');
    assert.ok(!/\b(document|window|localStorage|Math\.random|Date\.now)\b/.test(src), `js/sim/${f}`);
  }
});

test('the game never saves outside the Bridge and never generates sound', () => {
  const files = [];
  const walk = (d) => readdirSync(d).forEach((f) => {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.js')) files.push(p);
  });
  walk(join(root, 'js'));
  for (const p of files) {
    const src = readFileSync(p, 'utf8');
    assert.ok(!/localStorage|sessionStorage|indexedDB|document\.cookie/.test(src), `browser storage in ${p}`);
    assert.ok(!/createOscillator|OscillatorNode|createScriptProcessor|AudioWorklet|createPeriodicWave/.test(src), `generated sound in ${p}`);
    if (!p.includes(join('js', 'platform'))) assert.ok(!/\bbridge\./.test(src), `Bridge call outside the platform module: ${p}`);
  }
});

test('project files are in place and the title matches everywhere', () => {
  for (const p of ['index.html', 'playgama-bridge.js', 'playgama-bridge-config.json', 'css/game.css', 'js/boot.js',
    'CLAUDE.md', 'README.md', 'docs/DESIGN.md', 'docs/QUESTIONS.md', 'docs/ASSETS.md', 'tools/bridge-version.txt']) {
    assert.ok(existsSync(join(root, p)), `missing: ${p}`);
  }
  assert.equal(GAME_TITLE, 'Brand New Motors');
  assert.ok(read('index.html').includes(`<title>${GAME_TITLE}</title>`), 'page title');
  assert.ok(read('README.md').startsWith(`# ${GAME_TITLE}\n`), 'README heading');
  assert.ok(read('docs/DESIGN.md').includes(`Title: ${GAME_TITLE}.`), 'DESIGN title');
  JSON.parse(read('playgama-bridge-config.json'));
  const html = read('index.html');
  const firstScript = html.match(/<script[^>]*>/)[0];
  assert.ok(firstScript.includes('src="playgama-bridge.js"') && !/async|defer|module/.test(firstScript), 'Bridge is the first script, loaded normally');
});
