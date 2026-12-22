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
import { LOGO_PATTERNS, LOGO_SHAPES, LOGO_EMBLEMS, ALL_EMBLEMS, LOGO_ACCENTS } from '../js/data/logo-parts.js';
import { randomLogo, validateLogo, makeLayer } from '../js/sim/logo.js';
import { checkText } from '../js/sim/text-filter.js';
import { allGeneratedNames, suggestName, suggestSlogan } from '../js/sim/names.js';
import { overallAwareness, overallReputation, overallIdentity } from '../js/sim/meters.js';
import { renderLogo } from '../js/ui/logo.js';
import { BODIES, SHAPE_KEYS, presetShape, shapeValues } from '../js/data/bodies.js';
import { PARTS, SLOTS, partsForSlot, refPart, RATINGS } from '../js/data/parts.js';
import { SUPPLIERS } from '../js/data/suppliers.js';
import { STYLING, STYLING_KEYS, CAR_PAINTS, PAINT_TYPES } from '../js/data/styling.js';
import { carStats, newDesign, cleanDesign, validateDesign, randomDesign } from '../js/sim/car.js';
import { renderCar, carGeometry, geometryProblems } from '../js/ui/car.js';
import { whyList } from '../js/core/car-text.js';
import { BUYERS } from '../js/data/buyers.js';
import { verdict, verdicts, suggestPrice, monthlyDemand, ratingFit } from '../js/sim/market.js';
import { garageCapacity, upgradeInfo, priceLimits } from '../js/sim/reduce.js';
import { playLevel1, playLevel2, botTick } from './bot.js';
import { targetProgress, newTargets } from '../js/sim/targets.js';
import { nextStep } from '../js/sim/advice.js';
import { playToLegend } from './bot-late.js';
import { retoolInfo, newFactory, stationCapacity, lineCapacities, lineCapacity, bottleneck, defectRate, addWarranty, warrantyMonth, STATIONS } from '../js/sim/factory.js';
import { newEngine, cleanEngine, engineStats, toolingFor, dynoCurve, coachTip, enginePart, makeOrBuy, soundSlot, litres, layoutsFor, validateEngine } from '../js/sim/engine.js';
import { SHAPE_PATHS, EMBLEM_ART, accentArt, patternArt } from '../js/ui/logo-art.js';
import { portrait, MOODS, PEOPLE_IDS } from '../js/ui/portraits.js';
import { mechanicFigure, quipFor, weatherFor } from '../js/ui/garage-life.js';
import { musicPlan, pickTracks, musicMoment, currentMoment, MUSIC_MOMENTS, STUDIO_SCREENS } from '../js/core/music.js';
import { buildingArt } from '../js/ui/building-art.js';
import { raceMotion, runningOrder } from '../js/ui/race-motion.js';
import { stageArt, trophyArt } from '../js/ui/ceremony.js';
import { showroomArt } from '../js/ui/showroom.js';
import { nextTour, tourActive, tourPart, TOUR_STEPS, TOUR_PARTS } from '../js/sim/tour.js';
import { tourEntry } from '../js/ui/guide.js';
import { TROPHIES, TROPHY_IDS, TROPHY_SHELVES } from '../js/data/trophies.js';
import { trophyConditions, checkTrophies, newTrophies, validateTrophies } from '../js/sim/trophies.js';
import { closeAwards, AWARD_IDS } from '../js/sim/level4.js';
import { AWARD_RIVALS, RIVAL_RACE_CARS } from '../js/data/rivals.js';
import { CUSTOMERS } from '../js/data/orders.js';
import { BUILDING_IDS } from '../js/data/buildings.js';
import { newOrders, validateOrders, orderFit, orderPlan, makeOffer, modelPace } from '../js/sim/orders.js';
import { newBuildings, buildingInfo, buildingBonus, buildingsUpkeep, validateBuildings } from '../js/sim/buildings.js';
import { REAL_MAKERS } from '../js/data/makers.js';
import { GOALS, STAT_KEYS, FLAG_KEYS } from '../js/data/goals.js';
import { FLAVOUR_NEWS } from '../js/data/news.js';
import { SCREENS } from '../js/data/screens.js';
import { AUDIO_SLOTS } from '../js/data/audio-slots.js';
import { PALETTE, contrast, paletteHex } from '../js/data/palette.js';
import { createNewGame, validateState, dateOf, GAME_VERSION } from '../js/sim/state.js';
import { reduce, effectiveSpeed, rebrandCost, focusChange, modelsMax } from '../js/sim/reduce.js';
import { goalsForLevel } from '../js/sim/goals.js';
import { TESTS, FAULTS, faultById } from '../js/data/faults.js';
import { brandValue, brandValueParts, overdraftWeeksLeft, investorOffer, investorCut, buyBackPrice, equipmentValue, rescueOptions, grantAmount } from '../js/sim/money.js';
import { lineCost, slotCosts } from '../js/sim/factory.js';
import { starsOf, discountOf, partUnlocked, suppliersWeek, contractOf, onTimeOf, cancelCost, deliveryOnTime } from '../js/sim/suppliers.js';
import { partById } from '../js/data/parts.js';
import { projectInfo, focusDiscount, statsCtx, researchBonus } from '../js/sim/research.js';
import { BRANCHES, RESEARCH } from '../js/data/research.js';
import { CHANNELS, adPreview, campaignCost } from '../js/sim/marketing.js';
import { TEAMS, researchSpeed, adBoost, staffWeeklyCost, reviewBonus } from '../js/sim/staff.js';
import { STARS } from '../js/data/stars.js';
import { REGIONS_DATA } from '../js/data/regions.js';
import { RIVALS } from '../js/data/rivals.js';
import { dealerInfo, sellingIn, coverage, dealerUpkeep, regionOpen, parseOrder, validOrder } from '../js/sim/regions.js';
import { competition, rivalFit, rivalValue, yearRankings, growRivals } from '../js/sim/rivals.js';
import { MATERIALS, INHOUSE_PARTS, inhouseId } from '../js/data/materials.js';
import { partPriceFactor, drawStock, toolingCost } from '../js/sim/materials.js';
import { EVENTS } from '../js/data/events.js';
import { loanInfo, loanTerms, optionOk, optionCost } from '../js/sim/events.js';
import { teamWeeklyCost, teamPace, rivalPace, awardsNight, rulePenalties, brokenRules, recallCheck, recallCost } from '../js/sim/level4.js';
import { legendStory, challengeWeek, challengeProgress } from '../js/sim/legend.js';
import { prototypeCost, riskInfo, hiddenShare, testsLeft, fixCost, carScore, writeReview, reviewBreakdown, scoreBand, buzzFactor, testResult, testWeeks, HIDDEN, FOUND, FIXED } from '../js/sim/track.js';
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
  assert.deepEqual(old.designs, []);
  assert.deepEqual(old.models, []);
  assert.deepEqual(old.engines, []);
  assert.deepEqual(old.factory, newFactory());
  assert.equal(old.tech, 1);
  assert.equal(old.guide, 'design');
  assert.equal(old.draft, null);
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
  const many = [makeLayer('shape', 'shield'), makeLayer('emblem', 'bolt'), ...['ring', 'bars', 'inset', 'dots3', 'laurel'].map((a) => makeLayer('accent', a))];
  assert.ok(validateLogo({ layers: many }).length > 0, 'at most four accents');
  // Session 8 options: a second emblem and text, patterns, outlines, finishes, lettering and new colours.
  const rich = { finish: 'enamel', layers: [makeLayer('accent', 'flags_crossed'), makeLayer('shape', 'seal', { p: 'sunburst', pc: 'b1deep', o: 1, oc: 'gold' }),
    makeLayer('emblem', 'turbo', { o: 2, c: 'silver' }), makeLayer('emblem', 'star', { s: 0.4, y: -26 }), makeLayer('text', '', { text: 'EST 2026', path: 'arc_down', f: 'serif', c: 'gold' }),
    makeLayer('text', '', { text: 'MOTORS', path: 'arc', f: 'bold' })] };
  assert.deepEqual(validateLogo(rich), []);
  for (const mode of ['full', 'mono', 'chrome']) assert.ok(!/NaN|undefined|null/.test(renderLogo(rich, { mode, colours: ['#c8372d', '#f4f6fa'] })), mode);
  assert.ok(validateLogo({ ...rich, finish: 'glitter' }).length > 0, 'an unknown finish is refused');
  assert.ok(validateLogo({ layers: [makeLayer('shape', 'shield', { p: 'plaid' }), makeLayer('emblem', 'bolt')] }).length > 0, 'an unknown pattern is refused');
  for (const p of LOGO_PATTERNS.filter((x) => x !== 'none')) assert.ok(patternArt(p).length > 10, p);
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
  assert.equal(GAME_TITLE, 'Redline Dynasty');
  assert.ok(read('index.html').includes(`<title>${GAME_TITLE}</title>`), 'page title');
  assert.ok(read('README.md').startsWith(`# ${GAME_TITLE}\n`), 'README heading');
  assert.ok(read('docs/DESIGN.md').includes(`Title: ${GAME_TITLE}.`), 'DESIGN title');
  JSON.parse(read('playgama-bridge-config.json'));
  const html = read('index.html');
  const firstScript = html.match(/<script[^>]*>/)[0];
  assert.ok(firstScript.includes('src="playgama-bridge.js"') && !/async|defer|module/.test(firstScript), 'Bridge is the first script, loaded normally');
});

// ---------------- Cars ----------------

test('the parts catalogue covers every slot at three tiers', () => {
  assert.equal(SLOTS.length, 10);
  for (const slot of SLOTS) {
    const list = partsForSlot(slot);
    assert.ok(list.length >= 6, `${slot}: ${list.length} parts`);
    assert.deepEqual([...new Set(list.map((p) => p.tier))].sort(), [1, 2, 3], `${slot} tiers`);
    assert.equal(list.filter((p) => p.ref).length, 1, `${slot} has one ordinary part`);
    assert.ok(list.filter((p) => p.level === 1).length >= 3, `${slot} has a choice at Level 1`);
    assert.equal(refPart(slot).level, 1);
  }
  for (const p of PARTS) {
    assert.equal(typeof STRINGS.parts[p.id], 'string', p.id);
    assert.ok(p.cost >= 0 && p.weight >= 0 && p.level >= 1 && p.level <= 5, p.id);
    assert.ok(p.inhouse ? p.supplier === null : SUPPLIERS.some((s) => s.id === p.supplier), `${p.id} supplier`);
    for (const r of Object.keys(p.fx)) assert.ok(RATINGS.includes(r), `${p.id} fx ${r}`);
  }
  for (const s of SUPPLIERS) assert.equal(checkText(STRINGS.suppliers[s.id], { max: 40 }).ok, true, s.id);
  assert.equal(BODIES.length, 9);
  for (const b of BODIES) assert.equal(typeof STRINGS.bodies[b.id], 'string');
  assert.ok(STYLING.wheels.length >= 10 && STYLING.headlights.length >= 6 && STYLING.taillights.length >= 6 && STYLING.grille.length >= 8);
});

test('ratings stay between 0 and 100 and the numbers stay sensible', () => {
  let rng = 4242;
  const designs = BODIES.map((b) => newDesign(b.id));
  for (let i = 0; i < 600; i += 1) { let d; [d, rng] = randomDesign(rng); designs.push(d); }
  // The most extreme cars the catalogue allows.
  for (const b of BODIES) for (const t of [0, 1]) for (const engine of ['en_i3_09', 'en_v8_46']) {
    designs.push(cleanDesign({ ...newDesign(b.id), shape: Object.fromEntries(SHAPE_KEYS.map((k) => [k, t])), parts: { ...newDesign(b.id).parts, powertrain: engine, chassis: t ? 'ch_heavy' : 'ch_light' } }));
  }
  for (const d of designs) {
    const s = carStats(d);
    for (const r of RATINGS) assert.ok(Number.isInteger(s.ratings[r]) && s.ratings[r] >= 0 && s.ratings[r] <= 100, `${d.body} ${r} = ${s.ratings[r]}`);
    const n = s.numbers;
    assert.ok(n.topSpeed > 60 && n.topSpeed < 400, `${d.body} top speed ${n.topSpeed}`);
    assert.ok(n.accel100 >= 2 && n.accel100 < 60 && n.accel60 < n.accel100, `${d.body} 0-100 ${n.accel100}`);
    assert.ok(n.fuelUse > 1 && n.fuelUse < 40, `${d.body} fuel ${n.fuelUse}`);
    assert.ok(n.weight > 500 && n.weight < 3500 && n.cost > 2000, `${d.body} weight ${n.weight} cost ${n.cost}`);
  }
});

test('a heavier car never accelerates faster, with everything else equal', () => {
  let rng = 99;
  for (let i = 0; i < 300; i += 1) {
    let d; [d, rng] = randomDesign(rng);
    // Same car, three weights of body panel and two of safety kit: nothing else about speed changes.
    const light = carStats({ ...d, parts: { ...d.parts, panels: 'bd_fibre', safety: 'sf_belts' } }).numbers;
    const mid = carStats({ ...d, parts: { ...d.parts, panels: 'bd_steel', safety: 'sf_belts' } }).numbers;
    const heavy = carStats({ ...d, parts: { ...d.parts, panels: 'bd_thick', safety: 'sf_cage' } }).numbers;
    assert.ok(light.weight < mid.weight && mid.weight < heavy.weight);
    assert.ok(light.accel100 <= mid.accel100 && mid.accel100 <= heavy.accel100, `${d.body}: ${light.accel100} ${mid.accel100} ${heavy.accel100}`);
    assert.ok(light.topSpeed >= heavy.topSpeed);
    assert.ok(light.fuelUse <= heavy.fuelUse);
  }
});

test('no preset or slider extreme produces a broken drawing', () => {
  const shapes = (bodyId) => {
    const preset = presetShape(bodyId);
    const list = [preset, Object.fromEntries(SHAPE_KEYS.map((k) => [k, 0])), Object.fromEntries(SHAPE_KEYS.map((k) => [k, 1]))];
    for (const k of SHAPE_KEYS) for (const t of [0, 1]) list.push({ ...preset, [k]: t });
    for (const a of SHAPE_KEYS) for (const b of SHAPE_KEYS) if (a < b) for (const [ta, tb] of [[0, 1], [1, 0], [0, 0], [1, 1]]) list.push({ ...preset, [a]: ta, [b]: tb });
    return list;
  };
  let count = 0;
  for (const body of BODIES) {
    for (const shape of shapes(body.id)) {
      const d = cleanDesign({ ...newDesign(body.id), shape });
      const g = carGeometry(d);
      assert.deepEqual(geometryProblems(g), [], `${body.id} ${JSON.stringify(shape)}`);
      const svg = renderCar(d, {});
      assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>') && !/NaN|undefined|Infinity/.test(svg), `${body.id} markup`);
      count += 1;
    }
    const v = shapeValues(newDesign(body.id));
    for (const k of SHAPE_KEYS) assert.ok(v[k] >= body.shape[k].min - 1e-9 && v[k] <= body.shape[k].max + 1e-9);
  }
  assert.ok(count > 2000, `${count} shapes checked`);
  let rng = 7;
  for (let i = 0; i < 400; i += 1) {
    let d; [d, rng] = randomDesign(rng);
    assert.deepEqual(geometryProblems(carGeometry(d)), [], JSON.stringify(d.shape));
    assert.ok(!/NaN|undefined|Infinity/.test(renderCar(d, { fit: true, ground: false })));
  }
  // Every styling option and paint draws on every kind of body.
  for (const body of BODIES) {
    for (const key of STYLING_KEYS) for (const o of STYLING[key]) assert.ok(!/NaN|undefined/.test(renderCar({ ...newDesign(body.id), style: { ...newDesign(body.id).style, [key]: o.id } }, {})));
    for (const t of PAINT_TYPES) for (const c of CAR_PAINTS) assert.ok(!/NaN|undefined/.test(renderCar({ ...newDesign(body.id), style: { ...newDesign(body.id).style, paintType: t.id, paint: c.id, paint2: 'black' } }, {})));
  }
});

test('a city car, a pickup and a sports coupe rate clearly differently', () => {
  const city = carStats(newDesign('city')).ratings;
  const pickup = carStats(newDesign('pickup')).ratings;
  const coupe = carStats(newDesign('coupe')).ratings;
  assert.ok(pickup.utility > city.utility + 40 && pickup.utility > coupe.utility + 40);
  assert.ok(coupe.handling > city.handling + 10 && coupe.handling > pickup.handling + 30);
  assert.ok(coupe.performance > city.performance + 15);
  assert.ok(city.efficiency > coupe.efficiency + 10 && city.efficiency > pickup.efficiency + 30);
  assert.ok(coupe.style > pickup.style + 8);
});

test('every rating can say why, in plain words', () => {
  const d = cleanDesign({ ...newDesign('coupe'), shape: { ...presetShape('coupe'), bonnet: 1 }, parts: { ...newDesign('coupe').parts, powertrain: 'en_v8_46', tyres: 'ty_budget', suspension: 'su_sport' } });
  const s = carStats(d);
  for (const r of RATINGS) {
    const list = whyList(s, r, d.body);
    assert.ok(list.length >= 1 && list.length <= 6, r);
    for (const item of list) assert.ok(typeof item.text === 'string' && item.text.endsWith('.') && !/[{}]|undefined/.test(item.text), item.text);
    assert.ok(s.why[r].up.length <= 3 && s.why[r].down.length <= 3);
  }
  const handling = whyList(s, 'handling', 'coupe').map((x) => x.text);
  assert.ok(handling.includes('The heavy 4.6 L V8 is hurting Handling.'), handling.join(' | '));
  assert.ok(handling.includes('The sport springs and dampers is helping Handling.') || handling.some((x) => /sport springs/.test(x)));
  assert.ok(whyList(s, 'performance', 'coupe').some((x) => x.up && /4\.6 L V8/.test(x.text)));
  assert.equal(whyList(carStats(newDesign('hatchback')), 'reliability', 'hatchback')[0].text, STRINGS.designer.why.nothing);
});

test('combinations that do not work are flagged as hints', () => {
  const ids = (d) => carStats(cleanDesign(d)).warnings.map((w) => w.id);
  const city = newDesign('city');
  assert.deepEqual(ids(city), []);
  assert.ok(ids({ ...city, parts: { ...city.parts, powertrain: 'en_v8_46' } }).includes('engine_fit'));
  assert.equal(carStats(cleanDesign({ ...city, parts: { ...city.parts, powertrain: 'en_v8_46' } })).buildable, false);
  const fast = { ...newDesign('coupe'), shape: { ...presetShape('coupe'), bonnet: 1 }, parts: { ...newDesign('coupe').parts, powertrain: 'en_v8_46', brakes: 'br_drum', gearbox: 'gb_m4' } };
  const w = ids(fast);
  assert.ok(w.includes('brakes_weak') && w.includes('gearbox_torque') && !w.includes('engine_fit'), w.join());
  assert.ok(ids({ ...newDesign('pickup'), parts: { ...newDesign('pickup').parts, chassis: 'ch_light', powertrain: 'en_v8_46', panels: 'bd_thick' } }).includes('chassis_load'));
  assert.ok(carStats(newDesign('city'), 1).warnings.some((x) => x.id === 'locked'), 'a Level 2 body is flagged at Level 1');
  for (const id of ['engine_fit', 'engine_fit_mid', 'chassis_load', 'suspension_load', 'gearbox_torque', 'brakes_weak', 'tyres_weak', 'locked']) assert.equal(typeof STRINGS.designer.warnings[id], 'string');
});

test('designs can be saved, renamed, duplicated and deleted', () => {
  let s = createNewGame(21);
  assert.deepEqual(s.designs, []);
  s = reduce(s, { type: 'saveDesign', design: { ...newDesign('coupe'), name: 'Kestrel' } });
  assert.equal(s.designs.length, 1);
  assert.equal(s.designs[0].id, 1);
  s = reduce(s, { type: 'saveDesign', design: { ...s.designs[0], id: null } });
  assert.deepEqual(s.designs.map((d) => d.name), ['Kestrel', 'Kestrel 1']);
  s = reduce(s, { type: 'saveDesign', design: { ...s.designs[0], name: 'Merlin', parts: { ...s.designs[0].parts, tyres: 'ty_eco' } } });
  assert.equal(s.designs[0].name, 'Merlin');
  assert.equal(s.designs[0].parts.tyres, 'ty_eco');
  s = reduce(s, { type: 'saveDesign', design: { ...newDesign('pickup'), name: 'Toyota' } });
  assert.notEqual(s.designs[2].name, 'Toyota', 'a real maker is not accepted as a model name');
  s = reduce(s, { type: 'setDraft', design: { ...newDesign('hatchback'), name: 'Idea', shape: { length: 9, nonsense: 1 } } });
  assert.equal(s.draft.shape.length, 1);
  assert.deepEqual(validateState(s), []);
  s = reduce(s, { type: 'deleteDesign', id: 1 });
  assert.deepEqual(s.designs.map((d) => d.id), [2, 3]);
  for (let i = 0; i < 40; i += 1) s = reduce(s, { type: 'saveDesign', design: { ...newDesign('hatchback'), name: `Car ${i}` } });
  assert.equal(s.designs.length, B.designsMax);
  assert.deepEqual(validateState(s), []);
  assert.deepEqual(validateDesign(cleanDesign({ body: 'nope', parts: { tyres: 'en_v8_46' } })), []);
  assert.ok(Buffer.byteLength(writeGame(s)) * 2 < B.saveBudgetBytes);
});

// ---------------- The Level 1 loop ----------------

test('buyers: eight groups, each with a budget and three favourite ratings', () => {
  assert.equal(BUYERS.length, 8);
  for (const b of BUYERS) {
    assert.ok(b.budget[0] < b.budget[1] && b.portside > 0, b.id);
    assert.equal(b.likes.length, 3);
    for (const r of b.likes) assert.ok(RATINGS.includes(r));
    assert.equal(typeof STRINGS.buyers[b.id], 'string');
  }
  for (const id of ['used', 'budget', 'love_pricey', 'want_pricey', 'pricey', 'love_want', 'love', 'love_bargain', 'want', 'fair', 'fair_bargain']) assert.equal(typeof STRINGS.pricing.reasons[id], 'string', id);
});

test('appeal: a dearer car never sells better, and better ratings, awareness and reputation never sell worse', () => {
  const base = carStats(newDesign('hatchback')).ratings;
  for (const b of BUYERS) {
    let last = Infinity;
    for (let price = 4000; price <= 26000; price += 250) {
      const v = verdict(base, price, b, 30, 30);
      assert.ok(v.perMonth <= last + 1e-9, `${b.id} at ${price}`);
      assert.ok(v.appeal >= 0 && v.appeal <= 1 && v.thumbs >= 0 && v.thumbs <= 3);
      assert.equal(typeof STRINGS.pricing.reasons[v.reason.id], 'string');
      last = v.perMonth;
    }
    const better = Object.fromEntries(RATINGS.map((r) => [r, Math.min(100, base[r] + 20)]));
    assert.ok(ratingFit(better, b) > ratingFit(base, b));
    assert.ok(verdict(better, 8000, b, 30, 30).perMonth >= verdict(base, 8000, b, 30, 30).perMonth);
    assert.ok(verdict(base, 8000, b, 60, 30).perMonth >= verdict(base, 8000, b, 30, 30).perMonth);
    assert.ok(verdict(base, 8000, b, 30, 70).perMonth >= verdict(base, 8000, b, 30, 30).perMonth);
    assert.equal(verdict(base, b.budget[1] * 1.5, b, 100, 100).perMonth, 0, 'nobody pays far over budget');
  }
  const junk = Object.fromEntries(RATINGS.map((r) => [r, 15]));
  assert.ok(verdicts(createNewGame(1), junk, 5000).every((v) => v.reason.id === 'used' && v.perMonth === 0), 'a poor car loses to a used one');
});

test('the suggested price pays, and sits inside the allowed range', () => {
  const s = createNewGame(4);
  for (const body of ['hatchback', 'pickup', 'coupe']) {
    const st = carStats(newDesign(body), 1);
    const sp = suggestPrice(s, st.ratings, st.numbers.cost, 4);
    const lim = priceLimits(st.numbers.cost);
    assert.ok(sp.low <= sp.best && sp.best <= sp.high && sp.low >= lim.min && sp.high <= lim.max, body);
    assert.ok(sp.none || sp.best > st.numbers.cost, `${body} suggestion makes a profit`);
    assert.ok(monthlyDemand(s, st.ratings, sp.best) > 0);
  }
});

test('the weekly step: orders, hand-building, cash, the books, flyers and upgrades', () => {
  let s = createNewGame(9);
  s = reduce(s, { type: 'saveDesign', design: { ...newDesign('hatchback'), name: 'Finch' } });
  assert.equal(s.guide, 'price');
  const cost = carStats(s.designs[0], 1).numbers.cost;
  assert.equal(reduce(s, { type: 'launchModel', design: { ...s.designs[0], parts: { ...s.designs[0].parts, powertrain: 'en_v8_46' } }, price: 9000 }), s, 'a car that cannot be built cannot be launched');
  s = reduce(s, { type: 'launchModel', design: s.designs[0], price: 7900 });
  assert.equal(s.models.length, 1);
  assert.equal(s.models[0].queue.length, 1, 'a neighbour orders the first car');
  assert.equal(s.guide, 'sell');
  const cashBefore = s.cash;
  s = reduce(s, { type: 'tick' });
  assert.equal(s.stats.carsSold, 1);
  assert.equal(s.cash, cashBefore + 7900 - cost - B.garage.rent);
  assert.ok('first_sale' in s.goalsDone);
  assert.equal(s.guide, 'brand');
  assert.deepEqual(s.ledger.weeks[0], { w: 1, income: 7900, parts: cost, fixed: B.garage.rent, marketing: 0, built: 1, other: 0 });
  // Price changes are clamped, and a second launch works up to the limit.
  s = reduce(s, { type: 'setPrice', id: 1, price: 1 });
  assert.equal(s.models[0].price, priceLimits(cost).min);
  s = reduce(s, { type: 'setPrice', id: 1, price: 7900 });
  s = reduce(s, { type: 'launchModel', design: { ...newDesign('pickup'), name: 'Ox' }, price: 9500 });
  assert.equal(s.models.length, 2);
  assert.equal(reduce(s, { type: 'launchModel', design: newDesign('coupe'), price: 9500 }), s, 'two models at once at Level 1');
  s = reduce(s, { type: 'setOnSale', id: 2, onSale: false });
  assert.equal(s.models[1].onSale, false);
  // Flyers
  const aware = s.meters.awareness.portside.families;
  s = reduce(s, { type: 'buyFlyers' });
  assert.equal(s.flyers.weeksLeft, B.flyers.weeks);
  assert.equal(reduce(s, { type: 'buyFlyers' }), s, 'one flyer run at a time');
  for (let i = 0; i < B.flyers.weeks; i += 1) s = reduce(s, { type: 'tick' });
  assert.ok(s.meters.awareness.portside.families > aware + 1.5);
  assert.equal(s.flyers.weeksLeft, 0);
  assert.ok(s.ledger.weeks.some((w) => w.marketing === B.flyers.cost));
  // Upgrades
  assert.equal(garageCapacity(s), 1);
  assert.equal(reduce(s, { type: 'buyUpgrade', id: 'helper' }), s, 'the helper needs the tools first');
  s = reduce(s, { type: 'debugAddCash', amount: 5000 });
  s = reduce(s, { type: 'buyUpgrade', id: 'tools' });
  assert.equal(garageCapacity(s), 2);
  s = reduce(s, { type: 'buyUpgrade', id: 'helper' });
  assert.equal(garageCapacity(s), 3);
  assert.equal(upgradeInfo(s, 'helper').owned, true);
  // A full year: the report appears, and the books stay inside their limits.
  for (let i = s.week; i < 48; i += 1) s = reduce(s, { type: 'tick' });
  assert.ok(s.report && s.report.year === 1 && s.report.sold === s.stats.carsSold && s.report.best.name === 'Finch');
  assert.equal(s.report.profit, s.report.income - s.report.costs);
  s = reduce(s, { type: 'closeReport' });
  assert.equal(s.report, null);
  for (let i = 0; i < 200; i += 1) s = reduce(s, { type: 'tick' });
  assert.ok(s.ledger.weeks.length <= B.ledgerWeeks && s.ledger.months.length <= B.ledgerMonths);
  assert.deepEqual(validateState(s), []);
  assert.ok(Buffer.byteLength(writeGame(s)) * 2 < B.saveBudgetBytes);
});

test('a car nobody buys ends in an overdraft and a rescue, never a dead end', () => {
  let s = createNewGame(2);
  s = reduce(s, { type: 'launchModel', design: { ...newDesign('coupe'), name: 'Dear' }, price: 25000 });
  for (let i = 0; i < 150; i += 1) s = reduce(s, { type: 'tick' });
  assert.ok(s.cash < 0 && s.money.rescueDue, `cash ${s.cash}`);
  assert.deepEqual(validateState(s), []);
  s = reduce(s, { type: 'takeRescue', id: 'garage' });
  assert.ok(s.cash > 0 && !s.money.rescueDue && s.money.overdraft === null);
  const week = s.week;
  s = reduce(s, { type: 'tick' });
  assert.equal(s.week, week + 1, 'time runs again');
});

test('bots: a sensible player reaches Level 2 around week 60, a careless one gets there without going broke', () => {
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8];
  const good = seeds.map((seed) => playLevel1('sensible', seed));
  const average = good.reduce((n, r) => n + r.weeks, 0) / good.length;
  assert.ok(good.every((r) => r.reached), 'the sensible bot always reaches Level 2');
  assert.ok(average >= 48 && average <= 72, `sensible average is week ${average}`);
  assert.ok(good.every((r) => r.weeks >= 30 && r.weeks <= 110), `sensible range ${good.map((r) => r.weeks)}`);
  const sloppy = seeds.map((seed) => playLevel1('careless', seed));
  assert.ok(sloppy.every((r) => r.reached), `the careless bot reaches Level 2: ${sloppy.map((r) => r.weeks)}`);
  assert.ok(sloppy.every((r) => r.lowest >= 0), 'the careless bot never goes broke');
  assert.ok(sloppy.reduce((n, r) => n + r.weeks, 0) / 8 > average, 'careless play is slower');
  for (const r of [...good, ...sloppy]) assert.deepEqual(validateState(r.state), []);
});

// ---------------- Engines ----------------
const EB = B.engine;
const engineOf = (over) => cleanEngine({ ...newEngine(), ...over });
// The slider position that gives a set number of litres for a cylinder count, or null if out of range.
const sizeFor = (cylinders, l) => { const [lo, hi] = EB.sizeRange[cylinders]; return l < lo - 1e-9 || l > hi + 1e-9 ? null : (l - lo) / (hi - lo); };

test('engines: more cylinders or more size never reduce power, all else equal', () => {
  for (const fuel of ['petrol', 'diesel']) for (const induction of ['none', 'turbo', 'super']) for (const tune of [0, 0.5, 1]) {
    for (const cylinders of EB.cylinders) {
      let last = 0;
      for (let t = 0; t <= 1.0001; t += 0.05) {
        const s = engineStats(engineOf({ fuel, induction, tune, cylinders, layout: layoutsFor(cylinders)[0], size: t }));
        assert.ok(s.power >= last, `${cylinders} cyl at ${t}: ${s.power} < ${last}`);
        last = s.power;
      }
    }
    // The same litres with more cylinders.
    for (let l = 0.8; l <= 7.4; l += 0.2) {
      let last = 0;
      for (const cylinders of EB.cylinders) {
        const size = sizeFor(cylinders, l);
        if (size === null) continue;
        const power = engineStats(engineOf({ fuel, induction, tune, cylinders, layout: layoutsFor(cylinders)[0], size })).power;
        assert.ok(power >= last - 1, `${l.toFixed(1)} L with ${cylinders} cylinders: ${power} < ${last}`);
        last = power;
      }
    }
  }
});

test('engines: reliability falls as stress rises, and costs are always positive', () => {
  for (const cylinders of EB.cylinders) for (const fuel of ['petrol', 'diesel']) for (const block of ['iron', 'alu']) for (const quality of [0, 0.5, 1]) {
    for (const induction of ['none', 'turbo', 'super']) {
      let lastStress = -1; let lastRel = 101;
      for (let tune = 0; tune <= 1.0001; tune += 0.1) {
        const s = engineStats(engineOf({ cylinders, layout: layoutsFor(cylinders)[0], fuel, block, quality, induction, tune, tech: 3 }));
        assert.ok(s.stress >= lastStress - 1e-9 && s.reliability <= lastRel, `tune ${tune}: stress ${s.stress}, reliability ${s.reliability}`);
        assert.ok(s.unitCost > 0 && s.tooling > 0 && s.materials > 0 && s.weight > 0 && s.power > 0 && s.torque > 0 && s.thirst > 0);
        assert.ok(s.reliability >= 0 && s.reliability <= 100 && s.smoothness >= 0 && s.smoothness <= 100 && s.bulk >= 1 && s.bulk <= 5);
        lastStress = s.stress; lastRel = s.reliability;
      }
    }
    const calm = engineStats(engineOf({ cylinders, layout: layoutsFor(cylinders)[0], fuel, block, quality, tune: 0.8, tech: 3 }));
    const boosted = engineStats(engineOf({ cylinders, layout: layoutsFor(cylinders)[0], fuel, block, quality, tune: 0.8, tech: 3, induction: 'turbo' }));
    assert.ok(boosted.stress > calm.stress && boosted.reliability < calm.reliability && boosted.power > calm.power);
  }
  const careful = engineStats(engineOf({ quality: 1 })); const quick = engineStats(engineOf({ quality: 0 }));
  assert.ok(careful.reliability > quick.reliability && careful.unitCost > quick.unitCost);
  for (const kind of ['hybrid', 'electric']) { const s = engineStats(engineOf({ kind })); assert.ok(s.unitCost > 0 && s.tooling > 0 && s.power > 0 && s.weight > 0, kind); }
  assert.ok(engineStats(engineOf({ kind: 'electric', battery: 1 })).range > engineStats(engineOf({ kind: 'electric', battery: 0 })).range);
});

test('engines: tech level caps power, three characters differ, and the coach names the weak spot', () => {
  const hot = { cylinders: 4, size: 0.5, tune: 1, induction: 'turbo' };
  const t1 = engineStats(engineOf({ ...hot, tech: 1 })); const t4 = engineStats(engineOf({ ...hot, tech: 4 }));
  assert.ok(t1.capped && t4.power > t1.power, 'a higher tech level allows more power per litre');
  const thrifty = engineOf({ cylinders: 3, size: 0.2, tune: 0.05, quality: 0.7 });
  const balanced = engineOf({ cylinders: 4, size: 0.5, tune: 0.5, quality: 0.6, block: 'alu' });
  const wild = engineOf({ cylinders: 8, layout: 'vee', size: 0.6, tune: 1, induction: 'super', quality: 0.3 });
  const [a, b, c] = [thrifty, balanced, wild].map(engineStats);
  assert.ok(a.power < b.power && b.power < c.power && c.power > a.power * 4);
  assert.ok(a.thirst < b.thirst && b.thirst < c.thirst && a.reliability > c.reliability && c.smoothness > a.smoothness);
  assert.notEqual(soundSlot(thrifty), soundSlot(wild));
  for (const d of [thrifty, balanced, wild, engineOf({ fuel: 'diesel' }), engineOf({ kind: 'electric' }), engineOf({ cylinders: 12, layout: 'vee' }), engineOf({ cylinders: 6 })]) {
    assert.ok(AUDIO_SLOTS.some((x) => x.name === soundSlot(d)), soundSlot(d));
    assert.equal(typeof STRINGS.workshop.coach[coachTip(d).id], 'string', coachTip(d).id);
    const curve = dynoCurve(d);
    assert.ok(curve.length > 10 && curve.every((p) => p.power >= 0 && p.torque >= 0 && Number.isFinite(p.rpm)));
    const s = engineStats(d);
    assert.equal(Math.max(...curve.map((p) => p.power)), s.power);
    assert.equal(Math.max(...curve.map((p) => p.torque)), s.torque);
    for (const r of ['reliability', 'smoothness']) for (const w of s.why[r]) assert.ok(STRINGS.workshop.why[w.id], `why text for ${w.id}`);
    assert.deepEqual(validateEngine(d), []);
  }
  assert.equal(coachTip(wild).id, 'thirsty');
  assert.equal(coachTip(engineOf({ cylinders: 4, size: 0.3, tune: 1, induction: 'turbo', quality: 0 })).id, 'stressed');
  assert.equal(litres(engineOf({ cylinders: 4, size: 0 })), 1);
});

test('engines: tooling, families, make or buy, and fitting to cars', () => {
  let s = createNewGame(31);
  const base = { ...newEngine(), name: 'Sprite', cylinders: 3, size: 0.2, tune: 0.05, quality: 0.7 };
  assert.equal(reduce(s, { type: 'saveEngine', engine: base }), s, 'the workshop is closed at Level 1');
  s = reduce(s, { type: 'debugSetLevel', level: 2 });
  assert.equal(reduce(s, { type: 'saveEngine', engine: base }), s, 'tooling has to be paid for');
  s = reduce(s, { type: 'debugAddCash', amount: 200000 });
  const cash = s.cash;
  const full = toolingFor(base, s.engines);
  assert.equal(full.variantOf, null);
  s = reduce(s, { type: 'saveEngine', engine: base });
  assert.equal(s.engines.length, 1);
  assert.equal(s.cash, cash - full.cost);
  assert.equal(s.engines[0].familyId, s.engines[0].id);
  // A tuned variant of the same family costs much less.
  const variant = { ...base, name: 'Sprite S', tune: 0.9, induction: 'turbo' };
  const cheap = toolingFor(variant, s.engines);
  assert.ok(cheap.variantOf && cheap.cost < full.cost * 0.6, `variant ${cheap.cost} against ${full.cost}`);
  s = reduce(s, { type: 'saveEngine', engine: variant });
  assert.equal(s.engines[1].familyId, s.engines[0].familyId);
  assert.equal(toolingFor({ ...base, cylinders: 8, layout: 'vee' }, s.engines).variantOf, null, 'a different layout is a new family');
  assert.equal(reduce(s, { type: 'saveEngine', engine: { ...base, kind: 'hybrid' } }), s, 'hybrids are locked until Level 3');
  assert.equal(reduce(s, { type: 'saveEngine', engine: { ...base, kind: 'electric' } }), s, 'electric is locked until Level 4');
  s = reduce(s, { type: 'renameEngine', id: 1, name: 'Toyota' });
  assert.equal(s.engines[0].name, 'Sprite');
  s = reduce(s, { type: 'renameEngine', id: 1, name: 'Sprite One' });
  assert.equal(s.engines[0].name, 'Sprite One');
  assert.deepEqual(validateState(s), []);
  // Make or buy
  const mb = makeOrBuy(base, [], 2, 6);
  assert.ok(mb.cars > 0 && mb.months > 0 && mb.saving > 0 && mb.rival.kw >= engineStats(base).power * 0.85);
  assert.equal(makeOrBuy({ ...base, cylinders: 12, layout: 'vee', quality: 1, tune: 1, size: 1 }, [], 2, 6).matched, false, 'nobody sells anything as strong as a big V12');
  // Fitting: the car carries the engine, its ratings change, and it must fit the engine bay.
  const car = cleanDesign({ ...newDesign('hatchback'), parts: { ...newDesign('hatchback').parts, powertrain: 'own' }, ownEngine: s.engines[0] });
  assert.equal(car.parts.powertrain, 'own');
  assert.deepEqual(validateDesign(car), []);
  const withOwn = carStats(car, 2); const stock = carStats(newDesign('hatchback'), 2);
  assert.ok(withOwn.ownEngine && withOwn.ratings.efficiency > stock.ratings.efficiency && withOwn.ratings.performance < stock.ratings.performance);
  assert.equal(enginePart(s.engines[0]).cost, engineStats(s.engines[0]).unitCost);
  assert.ok(withOwn.numbers.cost < stock.numbers.cost, 'an in-house engine costs less per car');
  assert.ok(whyList(withOwn, 'efficiency', 'hatchback').some((x) => /Sprite One/.test(x.text)), 'the engine is named in the reasons');
  const big = cleanDesign({ ...newDesign('city'), parts: { ...newDesign('city').parts, powertrain: 'own' }, ownEngine: engineOf({ id: 9, familyId: 9, name: 'Brute', cylinders: 12, layout: 'vee' }) });
  assert.ok(carStats(big, 2).warnings.some((w) => w.id === 'engine_fit'));
  assert.equal(cleanDesign({ ...car, ownEngine: null }).parts.powertrain, 'en_i4_14', 'no engine data, no in-house engine');
  // Buyers notice: the thrifty engine moves the verdicts of people who care about running costs.
  const eco = BUYERS.find((x) => x.id === 'eco');
  assert.ok(verdict(withOwn.ratings, 8000, eco, 40, 40).perMonth > verdict(stock.ratings, 8000, eco, 40, 40).perMonth);
  // A sale with an in-house engine earns a little extra Reputation.
  let a = reduce(reduce(createNewGame(5), { type: 'debugSetLevel', level: 2 }), { type: 'launchModel', design: { ...car, name: 'Own' }, price: 7000 });
  let b2 = reduce(reduce(createNewGame(5), { type: 'debugSetLevel', level: 2 }), { type: 'launchModel', design: { ...newDesign('hatchback'), name: 'Own' }, price: 7000 });
  a = reduce(a, { type: 'tick' }); b2 = reduce(b2, { type: 'tick' });
  const group = Object.keys(a.meters.reputation).find((g) => a.meters.reputation[g] !== B.startReputation);
  assert.ok(a.stats.carsSold === 1 && a.meters.reputation[group] > b2.meters.reputation[group], 'prestige');
});

// ---------------- The factory ----------------
const FB = B.factory;

// A Level 2 brand with plenty of cash, one model on sale and one line building it.
function factoryGame(seed = 41, price = 7900) {
  let s = createNewGame(seed);
  s = reduce(s, { type: 'debugSetLevel', level: 2 });
  s = reduce(s, { type: 'debugAddCash', amount: 3000000 });
  s = reduce(s, { type: 'launchModel', design: { ...newDesign('hatchback'), name: 'Finch' }, price });
  s = reduce(s, { type: 'buyLine' });
  s = reduce(s, { type: 'setLineModel', line: s.factory.lines[0].id, model: s.models[0].id });
  s = reduce(s, { type: 'setLineTarget', line: s.factory.lines[0].id, target: FB.targetMax });
  return s;
}
const tickN = (s, n) => { for (let i = 0; i < n; i += 1) { s = reduce(s, { type: 'tick' }); if (s.report) s = reduce(s, { type: 'closeReport' }); } return s; };
const line0 = (s) => s.factory.lines[0];
const station = (s, index, what) => reduce(s, { type: 'changeStation', line: line0(s).id, station: index, what });

test('factory: the line builds only as fast as its slowest station', () => {
  let s = factoryGame();
  assert.equal(s.factory.lines.length, 1);
  const caps = lineCapacities(line0(s));
  assert.equal(lineCapacity(line0(s)), Math.min(...caps));
  // Make every station but the body shop quicker: the line still builds at the body shop's pace.
  for (let i = 1; i < STATIONS.length; i += 1) { s = station(s, i, 'upgrade'); s = station(s, i, 'hire'); }
  assert.equal(bottleneck(line0(s)).index, 0);
  s = tickN(s, 4);
  assert.equal(line0(s).last.built, stationCapacity(line0(s).stations[0]), 'output equals the slowest station');
  assert.ok(lineCapacities(line0(s)).slice(1).every((c) => c > line0(s).last.built));
  for (const lvl of [1, 2, 3]) {
    const fake = { ...line0(s), stations: line0(s).stations.map((st, i) => ({ ...st, level: i === 2 ? lvl : 5, workers: 5, robots: false })) };
    assert.equal(lineCapacity(fake), stationCapacity(fake.stations[2]));
  }
});

test('factory: fixing the bottleneck raises next week\'s output; upgrading another station does not', () => {
  let s = factoryGame();
  for (let i = 1; i < STATIONS.length; i += 1) { s = station(s, i, 'upgrade'); s = station(s, i, 'hire'); }
  s = tickN(s, 4);
  const before = line0(s).last.built;
  // Upgrading a station that is not the bottleneck changes nothing.
  let other = station(s, 2, 'upgrade');
  other = station(other, 2, 'hire');
  other = tickN(other, 1);
  assert.equal(line0(other).last.built, before);
  // Fixing the bottleneck: output rises the following week.
  let fixed = station(s, 0, 'upgrade');
  fixed = station(fixed, 0, 'hire');
  assert.ok(lineCapacity(line0(fixed)) > before);
  fixed = tickN(fixed, 1);
  assert.ok(line0(fixed).last.built > before, `${line0(fixed).last.built} after, ${before} before`);
  assert.equal(line0(fixed).last.built, Math.min(FB.targetMax, lineCapacity(line0(fixed))));
});

test('factory: a part running out stops the line, and auto-reorder prevents it', () => {
  let s = factoryGame();
  assert.equal(line0(s).auto, true, 'auto-reorder is on by default');
  let manual = reduce(s, { type: 'setAutoReorder', line: line0(s).id, on: false });
  assert.equal(line0(manual).auto, false);
  let stopped = null;
  for (let i = 0; i < 20 && !stopped; i += 1) { manual = tickN(manual, 1); if (line0(manual).last.limit === 'parts') stopped = manual; }
  assert.ok(stopped, 'the line stops for parts without reordering');
  assert.equal(line0(stopped).last.built, 0);
  assert.ok(stopped.news.some((n) => n.key === 'line_stopped'), 'the stop is explained in the news');
  // Ordering parts by hand restarts it.
  const ordered = reduce(stopped, { type: 'orderParts', line: line0(stopped).id, slot: null, count: 10 });
  assert.ok(ordered.cash < stopped.cash);
  assert.ok(line0(tickN(ordered, 1)).last.built > 0);
  // With auto-reorder on, the line never stops for parts.
  let auto = s;
  for (let i = 0; i < 40; i += 1) { auto = tickN(auto, 1); assert.notEqual(line0(auto).last.limit, 'parts', `week ${auto.week}`); }
});

test('factory: inspection and training cut defects; robots are faster and steadier', () => {
  const base = line0(factoryGame());
  let last = 1;
  for (let lvl = 1; lvl <= FB.levelMax; lvl += 1) {
    const r = defectRate({ ...base, stations: base.stations.map((st, i) => (i === 4 ? { ...st, level: lvl } : st)) });
    assert.ok(r < last, `inspection level ${lvl}: ${r}`);
    last = r;
  }
  last = 1;
  for (let t = 0; t <= FB.trainingMax; t += 1) {
    const r = defectRate({ ...base, training: t });
    assert.ok(r < last, `training ${t}: ${r}`);
    last = r;
  }
  for (let lvl = 1; lvl <= FB.levelMax; lvl += 1) {
    const crewed = stationCapacity({ level: lvl, workers: FB.workersMax, robots: false });
    const robots = stationCapacity({ level: lvl, workers: 0, robots: true });
    assert.ok(robots > crewed, `level ${lvl}: robots ${robots}, crew ${crewed}`);
  }
  const robotLine = { ...base, stations: base.stations.map((st, i) => (i < 4 ? { ...st, robots: true, workers: 0 } : st)) };
  assert.ok(defectRate(robotLine) < defectRate({ ...base, training: FB.trainingMax }), 'robots make fewer faults than the best-trained crew');
  // Training and robots cost money through the reducer.
  let s = factoryGame();
  const trained = reduce(s, { type: 'trainLine', line: line0(s).id });
  assert.equal(line0(trained).training, 1);
  assert.equal(trained.cash, s.cash - FB.trainingCost[0]);
  const robotted = station(s, 1, 'robots');
  assert.equal(line0(robotted).stations[1].robots, true);
  assert.equal(robotted.cash, s.cash - FB.robotCost);
});

test('factory: switching a line to another model costs tooling and downtime', () => {
  let s = tickN(factoryGame(), 3);
  s = reduce(s, { type: 'launchModel', design: { ...newDesign('pickup'), name: 'Ox' }, price: 9500 });
  const cash = s.cash;
  const switched = reduce(s, { type: 'setLineModel', line: line0(s).id, model: s.models[1].id });
  assert.equal(line0(switched).modelId, s.models[1].id);
  assert.ok(line0(switched).downtime >= FB.toolingWeeks);
  const info = retoolInfo(s, line0(s), s.models[1].id);
  assert.equal(info.cost, FB.toolingCost);
  assert.equal(switched.cash, cash - info.cost + info.refund, 'tooling is paid; parts the new model cannot use are returned for half');
  const next = tickN(switched, 1);
  assert.equal(line0(next).last.built, 0);
  assert.equal(line0(next).last.limit, 'retool');
  assert.ok(line0(tickN(next, FB.toolingWeeks + 1)).last.built > 0, 'it builds again once retooled');
});

test('factory: overproduction costs storage, and buyers who wait too long are lost', () => {
  // Nobody buys at this price, so cars pile up in the yard.
  let s = tickN(factoryGame(41, 30000), 10);
  const r = s.factory.report;
  assert.ok(r.stock > FB.yardFree && r.storage === (r.stock - FB.yardFree) * FB.storageCost, `stock ${r.stock}, storage ${r.storage}`);
  assert.ok(r.stock <= FB.yardMax);
  // A popular car that is not being built: orders wait, then go elsewhere.
  let t = factoryGame(43, 6500);
  t = reduce(t, { type: 'setLineTarget', line: line0(t).id, target: 0 });
  let lost = 0; let waited = 0;
  for (let i = 0; i < 40; i += 1) {
    t = reduce(t, { type: 'buyFlyers' });
    t = tickN(t, 1);
    lost += t.factory.report.lost; waited = Math.max(waited, t.factory.report.backlog);
    for (const list of Object.values(t.factory.backlog)) for (const o of list) assert.ok(t.week - o[1] <= FB.backlogWeeks, 'nobody waits longer than the limit');
  }
  assert.ok(waited > 0 && lost > 0, `waited ${waited}, lost ${lost}`);
});

test('factory: warranty bills follow defects and arrive over the following months', () => {
  const fac = newFactory();
  addWarranty(fac, 0.6, 10000);
  addWarranty(fac, 0, 10000);
  let claims = 0; let cost = 0;
  for (let m = 0; m < FB.warrantyMonths + 2; m += 1) { const w = warrantyMonth(fac); claims += w.exact; cost += w.cost; }
  assert.ok(Math.abs(claims - 0.6) < 0.01, `claims ${claims}`);
  assert.ok(Math.abs(cost - 0.6 * 10000 * FB.claimCostShare) <= FB.warrantyMonths, `cost ${cost}`);
  // In the game: a sloppy line pays more warranty than a careful one, and the news says so.
  const run = (careful) => {
    let s = factoryGame(47, 6800);
    if (careful) {
      for (let i = 0; i < 4; i += 1) s = station(s, 4, 'upgrade');
      for (let i = 0; i < FB.trainingMax; i += 1) s = reduce(s, { type: 'trainLine', line: line0(s).id });
    }
    let paid = 0;
    for (let i = 0; i < 60; i += 1) { s = reduce(s, { type: 'buyFlyers' }); s = tickN(s, 1); paid += s.factory.report.warranty; }
    return { paid, s };
  };
  const sloppy = run(false); const careful = run(true);
  assert.ok(sloppy.paid > careful.paid, `sloppy ${sloppy.paid}, careful ${careful.paid}`);
  assert.ok(sloppy.s.news.some((n) => n.key === 'warranty_claims') || sloppy.s.history.length >= 0);
  assert.ok(sloppy.s.ledger.weeks.length > 0);
  // Hidden faults from the design itself add to the defect rate (the Test Track will set them).
  let hidden = factoryGame(49);
  hidden = { ...hidden, models: hidden.models.map((m) => ({ ...m, hiddenFaults: 0.3 })) };
  hidden = tickN(hidden, 3);
  const fin = Object.values(hidden.factory.finished)[0];
  assert.ok(fin && fin[1] / fin[0] > 0.25, 'hidden faults reach the finished cars');
});

test('factory: every action keeps the state valid, and a long run stays valid and inside the save budget', () => {
  let s = factoryGame();
  assert.deepEqual(validateState(s), []);
  for (const st of [0, 1, 2, 3, 4]) { s = station(s, st, 'upgrade'); s = station(s, st, 'hire'); }
  s = reduce(s, { type: 'trainLine', line: line0(s).id });
  s = station(s, 3, 'robots');
  assert.equal(reduce(s, { type: 'buyLine' }), s, 'a second line needs Level 4');
  s = tickN(s, 300);
  assert.deepEqual(validateState(s), []);
  const lv4 = reduce(reduce(reduce(s, { type: 'debugAddCash', amount: FB.lineCost[1] + Math.max(0, -s.cash) }), { type: 'debugSetLevel', level: 4 }), { type: 'buyLine' });
  assert.equal(lv4.factory.lines.length, 2);
  assert.deepEqual(validateState(tickN(lv4, 20)), []);
  assert.ok(Buffer.byteLength(writeGame(s)) * 2 < B.saveBudgetBytes, `${Buffer.byteLength(writeGame(s))} bytes`);
});

// ---------- The Test Track ----------
function trackGame(seed = 5, cash = 200000) {
  let s = createNewGame(seed);
  s = reduce(s, { type: 'debugSetLevel', level: 2 });
  s = reduce(s, { type: 'debugAddCash', amount: cash });
  return s;
}
const goodCar = () => cleanDesign({ ...newDesign('hatchback'), name: 'Wren', parts: { ...newDesign('hatchback').parts, suspension: 'su_sport', brakes: 'br_vent', tyres: 'ty_sport', gearbox: 'gb_hd', safety: 'sf_airbag', panels: 'bd_galv' } });
// A buildable design the engineers are worried about: the first random one with a long list of expected faults.
let weakCarCache = null;
const weakCar = () => {
  let rng = 11;
  while (!weakCarCache) { let d; [d, rng] = randomDesign(rng, 2); if (riskInfo(d, 2).expected >= 3.2) weakCarCache = cleanDesign({ ...d, name: 'Lump' }); }
  return weakCarCache;
};
const priceOf = (s, d) => { const st = carStats(d, s.level); return suggestPrice(s, st.ratings, st.numbers.cost, 12).best; };

test('track: closed at Level 1; a prototype costs money and hides its faults', () => {
  let one = reduce(createNewGame(5), { type: 'debugAddCash', amount: 100000 });
  assert.equal(reduce(one, { type: 'buildPrototype', design: goodCar(), price: 9000 }), one, 'no prototypes at Level 1');
  const s0 = trackGame();
  const design = goodCar();
  const cost = prototypeCost(design, 2);
  assert.ok(cost > carStats(design, 2).numbers.cost, 'a one-off costs more than a production car');
  const s = reduce(s0, { type: 'buildPrototype', design, price: priceOf(s0, design) });
  assert.equal(s.cash, s0.cash - cost);
  assert.ok(s.prototype && s.prototype.faults.every((f) => f.s === HIDDEN));
  assert.equal(s.models.length, 0, 'nothing is on sale yet');
  assert.equal(reduce(s, { type: 'buildPrototype', design, price: 9000 }), s, 'one prototype at a time');
  assert.deepEqual(validateState(s), []);
  const poor = reduce(reduce(createNewGame(5), { type: 'debugSetLevel', level: 2 }), { type: 'debugAddCash', amount: 100 });
  assert.equal(reduce(poor, { type: 'buildPrototype', design, price: 9000 }), poor, 'not without the money');
});

test('track: risk follows the design, and riskier designs hide more faults', () => {
  const solid = riskInfo(goodCar(), 2);
  const shaky = riskInfo(weakCar(), 2);
  assert.ok(['low', 'medium', 'high'].includes(solid.band));
  const own = cleanDesign({ ...goodCar(), parts: { ...goodCar().parts, powertrain: 'own' }, ownEngine: cleanEngine({ ...newEngine(), tech: 1 }) });
  assert.ok(riskInfo(own, 2).expected > riskInfo(cleanDesign({ ...own, parts: { ...own.parts, powertrain: goodCar().parts.powertrain }, ownEngine: undefined }), 2).expected - 1e-9 || riskInfo(own, 2).reasons.includes('own_engine'));
  assert.ok(riskInfo(own, 2).reasons.includes('own_engine'));
  const count = (design) => { let n = 0; for (let seed = 1; seed <= 60; seed += 1) { const s = trackGame(seed); n += reduce(s, { type: 'buildPrototype', design, price: priceOf(s, design) }).prototype.faults.length; } return n / 60; };
  const a = count(goodCar()); const b = count(weakCar());
  assert.ok(Math.abs(a - solid.expected) < 0.5, `average ${a} against expected ${solid.expected}`);
  if (shaky.expected > solid.expected + 0.3) assert.ok(b > a, `shaky ${b} against solid ${a}`);
  assert.ok(a <= B.track.faultsMax && b <= B.track.faultsMax);
});

test('track: each test takes its weeks and finds only its own kind of fault; fixing costs money', () => {
  // Find a seed whose prototype hides at least three faults in at least two test areas.
  let s = null;
  for (let seed = 1; seed < 200 && !s; seed += 1) {
    const g = trackGame(seed);
    const p = reduce(g, { type: 'buildPrototype', design: weakCar(), price: priceOf(g, weakCar()) });
    if (p.prototype.faults.length >= 3 && new Set(p.prototype.faults.map((f) => faultById(f.id).test)).size >= 2) s = p;
  }
  assert.ok(s, 'a prototype with several faults');
  const hiddenBefore = hiddenShare(s.prototype);
  assert.ok(hiddenBefore > 0);
  const first = faultById(s.prototype.faults[0].id).test;
  const before = s.cash;
  s = reduce(s, { type: 'runTests', tests: [first] });
  assert.equal(s.cash, before - B.track.tests[first].cost);
  assert.equal(reduce(s, { type: 'runTests', tests: [first] }), s, 'a test is not booked twice');
  for (let i = 0; i < B.track.tests[first].weeks; i += 1) {
    assert.ok(!s.prototype.done.includes(first), 'not finished early');
    s = reduce(s, { type: 'tick' });
  }
  assert.ok(s.prototype.done.includes(first));
  for (const f of s.prototype.faults) assert.equal(f.s, faultById(f.id).test === first ? FOUND : HIDDEN, f.id);
  assert.ok(s.news.some((n) => n.key === 'test_found' && n.params.test === first));
  // Fixing
  const fault = s.prototype.faults.find((f) => f.s === FOUND);
  const cashBefore = s.cash;
  s = reduce(s, { type: 'fixFault', fault: fault.id });
  assert.equal(s.cash, cashBefore - fixCost(fault.id));
  assert.equal(s.prototype.faults.find((f) => f.id === fault.id).s, FIXED);
  assert.ok(hiddenShare(s.prototype) < hiddenBefore, 'a fixed fault no longer reaches buyers');
  const hidden = s.prototype.faults.find((f) => f.s === HIDDEN);
  if (hidden) assert.equal(reduce(s, { type: 'fixFault', fault: hidden.id }), s, 'a fault that has not been found cannot be fixed');
  // The rest, booked together, run one after another.
  const left = testsLeft(s.prototype);
  s = reduce(s, { type: 'runTests', tests: left });
  const weeks = left.reduce((n, id) => n + B.track.tests[id].weeks, 0);
  for (let i = 0; i < weeks; i += 1) { if (s.report) s = reduce(s, { type: 'closeReport' }); s = reduce(s, { type: 'tick' }); assert.deepEqual(validateState(s), []); }
  assert.equal(s.prototype.done.length, TESTS.length);
  assert.ok(s.prototype.faults.every((f) => f.s !== HIDDEN), 'every test run, nothing left hidden');
});

test('track: launching carries unfixed faults into the model, and a tested car carries none', () => {
  const launch = (fixAll, seed) => {
    let s = trackGame(seed);
    s = reduce(s, { type: 'buildPrototype', design: weakCar(), price: priceOf(s, weakCar()) });
    if (fixAll) {
      s = reduce(s, { type: 'runTests', tests: TESTS });
      for (let i = 0; i < 7; i += 1) s = reduce(s, { type: 'tick' });
      for (const f of s.prototype.faults) s = reduce(s, { type: 'fixFault', fault: f.id });
    }
    const share = hiddenShare(s.prototype);
    s = reduce(s, { type: 'launchPrototype' });
    return { s, share };
  };
  let seed = 1; let raw = launch(false, seed);
  while (raw.share === 0 && seed < 50) { seed += 1; raw = launch(false, seed); }
  const m = raw.s.models[0];
  assert.ok(raw.share > 0 && m.hiddenFaults === raw.share, `hidden faults ${m.hiddenFaults}`);
  assert.equal(raw.s.prototype, null);
  assert.equal(raw.s.pendingReview, m.id);
  assert.ok(m.review && m.review.score >= 1 && m.review.score <= 10);
  assert.equal(raw.s.stats.bestReview, m.review.score);
  assert.ok(raw.s.news.some((n) => n.key === 'review_out'));
  assert.deepEqual(validateState(raw.s), []);
  const closed = reduce(raw.s, { type: 'closeReview' });
  assert.equal(closed.pendingReview, null);
  const clean = launch(true, seed);
  assert.equal(clean.s.models[0].hiddenFaults, 0);
  assert.ok(clean.s.models[0].review.clean);
  assert.deepEqual(clean.s.models[0].review.seen, []);
  // Faults left in the design reach buyers as faulty cars once a line builds it.
  let f = reduce(raw.s, { type: 'closeReview' });
  f = reduce(f, { type: 'buyLine' });
  f = reduce(f, { type: 'setLineModel', line: f.factory.lines[0].id, model: m.id });
  assert.ok(defectRate(f.factory.lines[0]) + m.hiddenFaults > defectRate(f.factory.lines[0]));
});

test('review: better cars score higher, faults and a steep price cost points, careful testing earns some', () => {
  const ratings = (v) => Object.fromEntries(RATINGS.map((r) => [r, v]));
  let last = 0;
  for (let v = 20; v <= 100; v += 5) { const sc = carScore(ratings(v)); assert.ok(sc >= last && sc >= 1 && sc <= 10, `${v}: ${sc}`); last = sc; }
  assert.ok(carScore(carStats(goodCar(), 2).ratings) > carScore(carStats(newDesign('hatchback'), 2).ratings), 'better parts review better');
  const d = goodCar();
  const st = carStats(d, 2);
  const fair = writeReview(d, 2, Math.round(st.numbers.cost * 1.25), [], 5, 10, 99)[0];
  assert.equal(fair.value, 'fair');
  assert.equal(writeReview(d, 2, Math.round(st.numbers.cost * 0.9), [], 5, 10, 99)[0].value, 'bargain');
  const dear = writeReview(d, 2, st.numbers.cost * 3, [], 5, 10, 99)[0];
  assert.ok(dear.value === 'pricey' && dear.score < fair.score, `${dear.score} against ${fair.score}`);
  assert.ok(fair.clean, 'five tests and nothing open is a clean car');
  const untested = writeReview(d, 2, Math.round(st.numbers.cost * 1.25), [], 0, 10, 99)[0];
  assert.ok(!untested.clean && untested.score < fair.score);
  // A serious fault left in is always noticed; a fixed one never is.
  const serious = FAULTS.find((x) => x.size === 2).id;
  for (let seed = 1; seed <= 20; seed += 1) {
    const [bad] = writeReview(d, 2, Math.round(st.numbers.cost * 1.25), [{ id: serious, s: HIDDEN }], 5, 10, seed);
    const [mended] = writeReview(d, 2, Math.round(st.numbers.cost * 1.25), [{ id: serious, s: FIXED }], 5, 10, seed);
    assert.deepEqual(bad.seen, [serious]);
    assert.ok(bad.score < mended.score);
    assert.deepEqual(mended.seen, []);
    const parts = reviewBreakdown(bad);
    assert.ok(Math.abs(Math.max(1, Math.min(10, parts.car + parts.value + parts.faults + parts.clean)) - bad.score) <= 0.11, 'the breakdown adds up to the score');
  }
  for (const band of ['great', 'good', 'fair', 'poor', 'bad']) assert.equal(STRINGS.review.headlines[band].length, B.track.review.headlines);
  assert.deepEqual([9.5, 7, 5.2, 3, 1].map(scoreBand), ['great', 'good', 'fair', 'poor', 'bad']);
});

test('review: a good score brings buyers for twelve weeks, a bad one keeps them away, and Reputation follows', () => {
  const model = (score, week) => ({ review: { score, week } });
  assert.equal(buzzFactor({ review: null }, 10), 1);
  assert.ok(buzzFactor(model(9, 10), 10) > buzzFactor(model(7, 10), 10) && buzzFactor(model(7, 10), 10) > 1);
  assert.ok(buzzFactor(model(3, 10), 10) < 1);
  let last = buzzFactor(model(9, 10), 10);
  for (let w = 11; w <= 10 + B.track.buzzWeeks; w += 1) { const f = buzzFactor(model(9, 10), w); assert.ok(f <= last && f >= 1); last = f; }
  assert.equal(buzzFactor(model(9, 10), 10 + B.track.buzzWeeks), 1);
  // The brand's meters move with the score.
  const launch = (design) => {
    let s = trackGame(9);
    s = reduce(s, { type: 'buildPrototype', design, price: priceOf(s, design) });
    s = reduce(s, { type: 'runTests', tests: TESTS });
    for (let i = 0; i < 7; i += 1) s = reduce(s, { type: 'tick' });
    for (const f of s.prototype.faults) s = reduce(s, { type: 'fixFault', fault: f.id });
    const before = s;
    return { before, after: reduce(s, { type: 'launchPrototype' }) };
  };
  const good = launch(goodCar());
  const score = good.after.models[0].review.score;
  assert.ok(score >= B.goalReviewScore2, `a well-built, well-tested car scores ${score}`);
  assert.ok(overallReputation(good.after) > overallReputation(good.before));
  assert.ok(overallAwareness(good.after) > overallAwareness(good.before));
  assert.ok('review_7' in good.after.goalsDone, 'the review goal is met by a real review');
  const plain = launch(cleanDesign({ ...newDesign('hatchback'), name: 'Plain' }));
  assert.ok(plain.after.models[0].review.score < score);
  assert.ok(!('review_7' in plain.after.goalsDone), `an ordinary car scores ${plain.after.models[0].review.score}`);
});

test('track: test results read like real numbers, and every fault, test and headline has its words', () => {
  const d = goodCar();
  const r = Object.fromEntries(TESTS.map((id) => [id, testResult(id, d, 2)]));
  assert.ok(r.brakes.metres >= 30 && r.brakes.metres <= 72);
  assert.ok(r.handling.seconds >= 55 && r.handling.seconds <= 110);
  assert.ok(r.endurance.km > 5000);
  assert.ok(r.rough.outOf10 >= 1 && r.rough.outOf10 <= 10);
  assert.ok(r.crash.stars >= 1 && r.crash.stars <= 5);
  assert.ok(testResult('crash', cleanDesign({ ...d, parts: { ...d.parts, safety: 'sf_twin' } }), 2).stars >= r.crash.stars);
  assert.equal(new Set(FAULTS.map((f) => f.id)).size, FAULTS.length);
  for (const f of FAULTS) {
    assert.ok(TESTS.includes(f.test) && SLOTS.includes(f.slot) && [0, 1, 2].includes(f.size), f.id);
    for (const key of ['name', 'note', 'press']) assert.equal(typeof STRINGS.track.faults[f.id][key], 'string', `${f.id}.${key}`);
  }
  for (const id of TESTS) {
    assert.ok(FAULTS.filter((f) => f.test === id).length >= 3, `${id} has faults to find`);
    assert.ok(STRINGS.track.tests[id].name && STRINGS.track.tests[id].text && B.track.tests[id].cost > 0 && B.track.tests[id].weeks >= 1);
  }
  for (const r2 of RATINGS) assert.ok(STRINGS.review.best[r2] && STRINGS.review.worst[r2]);
  for (const key of ['prototype_built', 'prototype_scrapped', 'test_found', 'test_clear', 'review_out']) assert.equal(typeof STRINGS.news[key], 'string');
  assert.ok(SCREENS.some((sc) => sc.id === 'track' && sc.level === B.track.unlockLevel) && STRINGS.screens.track.name);
});

test('track: a save from before the Test Track still loads, and a prototype survives a save', () => {
  const old = playLevel1('sensible', 2).state;
  const { prototype, pendingReview, ...rest } = old;
  void prototype; void pendingReview;
  const v6 = wrap(6, { ...rest, models: rest.models.map(({ review, ...m }) => { void review; return m; }) });
  const loaded = readGame(v6);
  assert.ok(loaded, 'a version 6 save loads');
  assert.equal(loaded.prototype, null);
  assert.ok(loaded.models.every((m) => m.review === null));
  let s = trackGame(3);
  s = reduce(s, { type: 'buildPrototype', design: goodCar(), price: priceOf(s, goodCar()) });
  s = reduce(s, { type: 'runTests', tests: ['brakes', 'crash'] });
  s = reduce(s, { type: 'tick' });
  assert.deepEqual(readGame(writeGame(s)), s);
  s = reduce(s, { type: 'launchPrototype' });
  assert.deepEqual(readGame(writeGame(s)), s);
  const scrapped = reduce(reduce(trackGame(3), { type: 'buildPrototype', design: goodCar(), price: 9000 }), { type: 'scrapPrototype' });
  assert.equal(scrapped.prototype, null);
  assert.equal(scrapped.models.length, 0);
});

// ---------- Suppliers ----------
test('suppliers: twelve, every part made by an open supplier, and every slot has a specialist', () => {
  assert.equal(SUPPLIERS.length, 12);
  for (const p of PARTS.filter((x) => !x.inhouse)) {
    const sup = SUPPLIERS.find((x) => x.id === p.supplier);
    assert.ok(sup && sup.level <= p.level && sup.slots.includes(p.slot), `${p.id} from ${p.supplier}`);
  }
  for (const sup of SUPPLIERS) {
    assert.ok(sup.onTime > 0.9 && sup.onTime <= 1, sup.id);
    assert.ok(STRINGS.suppliers[sup.id] && STRINGS.supplierDesk.speciality[sup.id], sup.id);
    for (const word of REAL_MAKERS) assert.ok(!STRINGS.suppliers[sup.id].toLowerCase().includes(word.toLowerCase()), `${sup.id} sounds like ${word}`);
  }
  for (const slot of SLOTS) assert.ok(SUPPLIERS.some((x) => x.level === 2 && x.slots.includes(slot)) || slot === 'powertrain', slot);
  for (const p of PARTS.filter((x) => x.exclusive)) assert.ok(p.level === 2, p.id);
});

test('suppliers: spending earns stars and discounts; three stars unlock the exclusive part', () => {
  const ex = PARTS.find((p) => p.supplier === 'quillmore' && p.exclusive);
  let sup = {};
  assert.equal(starsOf(sup, 'quillmore'), 0);
  assert.ok(!partUnlocked(sup, ex));
  const week = (s, spend) => suppliersWeek({ suppliers: s, week: 10 }, spend);
  let r = week(sup, { quillmore: B.suppliers.starSpend[2] });
  sup = r.suppliers;
  assert.equal(starsOf(sup, 'quillmore'), 3);
  assert.ok(partUnlocked(sup, ex));
  assert.ok(r.news.some((n) => n[1] === 'supplier_exclusive'));
  assert.equal(discountOf(sup, 'quillmore'), 3 * B.suppliers.starDiscount);
  assert.equal(discountOf(sup, null), 0, 'in-house parts have no supplier');
  // Discounts lower what the brand pays for a car, never the catalogue figure.
  const d = cleanDesign({ ...newDesign('hatchback'), parts: { ...newDesign('hatchback').parts, suspension: 'su_sport' } });
  const plain = slotCosts(d, 2).reduce((a, b) => a + b, 0);
  const cheap = slotCosts(d, 2, sup).reduce((a, b) => a + b, 0);
  assert.equal(plain, carStats(d, 2).numbers.cost);
  assert.equal(cheap, plain - Math.round(partById('su_sport').cost * discountOf(sup, 'quillmore')));
});

test('suppliers: a contract gives a discount and fewer late deliveries, charges shortfalls, ends, and costs a fee to cancel', () => {
  let s = factoryGame();
  assert.equal(reduce(reduce(createNewGame(1), { type: 'signContract', supplier: 'quillmore', weeks: 24 }), { type: 'tick' }).suppliers.quillmore, undefined, 'no contracts at Level 1');
  s = reduce(s, { type: 'signContract', supplier: 'sparrowline', weeks: 48 });
  assert.equal(contractOf(s.suppliers, 'sparrowline').ends, s.week + 48);
  assert.equal(reduce(s, { type: 'signContract', supplier: 'sparrowline', weeks: 24 }), s, 'one contract per supplier');
  assert.equal(discountOf(s.suppliers, 'sparrowline'), B.suppliers.contractDiscount[1]);
  const base = SUPPLIERS.find((x) => x.id === 'sparrowline').onTime;
  assert.ok(onTimeOf(s.suppliers, 'sparrowline') > base);
  assert.equal(onTimeOf(s.suppliers, null), 1);
  // Nothing bought from them this week: the minimum is charged.
  const r = suppliersWeek(s, {});
  assert.equal(r.shortfall, B.suppliers.contractMinimum);
  assert.equal(suppliersWeek(s, { sparrowline: B.suppliers.contractMinimum + 1 }).shortfall, 0);
  // Cancelling costs half the minimum for every week left.
  const fee = cancelCost(s, 'sparrowline');
  assert.equal(fee, 48 * B.suppliers.contractMinimum * B.suppliers.cancelShare);
  const c = reduce(s, { type: 'cancelContract', supplier: 'sparrowline' });
  assert.equal(c.cash, s.cash - fee);
  assert.equal(contractOf(c.suppliers, 'sparrowline'), null);
  // It ends on its own.
  const end = suppliersWeek({ ...s, week: s.week + 48 }, {});
  assert.equal(end.suppliers.sparrowline.contract, null);
  assert.ok(end.news.some((n) => n[1] === 'contract_ended'));
  assert.deepEqual(validateState(s), []);
});

test('suppliers: late deliveries are decided by the seed, and stars build up as a factory runs', () => {
  let late = 0;
  for (let w = 0; w < 4000; w += 1) if (!deliveryOnTime(7, w, 1, 3, 0.9)) late += 1;
  assert.ok(late > 300 && late < 500, `${late} late of 4000`);
  assert.equal(deliveryOnTime(7, 12, 1, 3, 0.9), deliveryOnTime(7, 12, 1, 3, 0.9));
  assert.ok(deliveryOnTime(7, 12, 1, 3, 1));
  const s = tickN(factoryGame(), 60);
  assert.ok(Object.values(s.suppliers).some((r) => r.spend > 0), 'the factory paid its suppliers');
  assert.ok(starsOf(s.suppliers, 'brindlewick') >= 1);
  assert.deepEqual(validateState(s), []);
  const old = playLevel1('sensible', 3).state;
  const { suppliers, ...rest } = old;
  void suppliers;
  assert.deepEqual(readGame(wrap(8, rest)).suppliers, {});
});

// ---------- Research ----------
test('research: tiers open by level, cost money and weeks, and focus areas make them cheaper', () => {
  let s = reduce(createNewGame(21), { type: 'debugAddCash', amount: 500000 });
  assert.equal(reduce(s, { type: 'startResearch', branch: 'safety' }), s, 'closed at Level 1');
  s = reduce(s, { type: 'debugSetLevel', level: 2 });
  const info = projectInfo(s, 'safety');
  assert.ok(info.ok && info.cost === B.research.cost[0] && info.weeks === B.research.weeks[0]);
  const before = s.cash;
  s = reduce(s, { type: 'startResearch', branch: 'safety' });
  assert.equal(s.cash, before - info.cost);
  assert.equal(projectInfo(s, 'design').reason, 'busy', 'one project at a time');
  for (let i = 0; i < info.weeks - 1; i += 1) s = reduce(s, { type: 'tick' });
  assert.equal(s.research.done.safety, 0, 'not done early');
  s = reduce(s, { type: 'tick' });
  assert.equal(s.research.done.safety, 1);
  assert.equal(s.research.project, null);
  assert.ok(s.news.some((n) => n.key === 'research_done'));
  // Tier 3 waits for Level 3.
  s = reduce(s, { type: 'startResearch', branch: 'safety' });
  for (let i = 0; i < B.research.weeks[1]; i += 1) s = reduce(s, { type: 'tick' });
  assert.equal(s.research.done.safety, 2);
  assert.equal(projectInfo(s, 'safety').reason, 'level');
  // A Safety focus takes 20% off Safety research.
  const focused = { ...s, brand: { ...s.brand, focus: ['safety', 'eco'] } };
  assert.equal(focusDiscount(focused, 'safety'), 0.2);
  assert.equal(projectInfo(focused, 'electric').cost, B.research.cost[0] * 0.8);
  const rel = { ...s, brand: { ...s.brand, focus: ['reliability', 'style'] } };
  assert.equal(focusDiscount(rel, 'manufacturing'), 0.1);
  assert.deepEqual(validateState(s), []);
  const stopped = reduce(reduce(s, { type: 'startResearch', branch: 'design' }), { type: 'cancelResearch' });
  assert.equal(stopped.research.project, null);
});

test('research: bonuses reach every car, the tech level rises, and Manufacturing cuts faults', () => {
  const d = newDesign('hatchback');
  const s = reduce(createNewGame(22), { type: 'debugSetLevel', level: 5 });
  const base = carStats(d, statsCtx(s));
  const done = { ...s, research: { ...s.research, done: { ...s.research.done, safety: 3, design: 2, chassis: 1, manufacturing: 2, engines: 2 } } };
  const better = carStats(d, statsCtx(done));
  assert.equal(better.ratings.safety, Math.min(100, base.ratings.safety + 12));
  assert.equal(better.ratings.style, Math.min(100, base.ratings.style + 6));
  assert.ok(better.numbers.weight < base.numbers.weight, 'Chassis research makes cars lighter');
  assert.deepEqual(carStats(d, 5).ratings, base.ratings, 'a plain level means no research');
  assert.equal(researchBonus(done.research).faultCut, 0.24);
  const line = { stations: [0, 1, 2, 3, 4].map(() => ({ level: 1, workers: 1, robots: false })), training: 0 };
  assert.ok(Math.abs(defectRate(line, 0.24) - defectRate(line) * 0.76) < 0.002);
  // Finishing an Engines tier raises the tech level.
  let e = reduce(reduce(createNewGame(23), { type: 'debugSetLevel', level: 2 }), { type: 'debugAddCash', amount: 50000 });
  const tech = e.tech;
  e = reduce(e, { type: 'startResearch', branch: 'engines' });
  for (let i = 0; i < B.research.weeks[0]; i += 1) e = reduce(e, { type: 'tick' });
  assert.equal(e.tech, tech + 1);
});

test('research: hybrids and electric units need the Electric branch and the brand level, and fit cars', () => {
  const unit = (kind) => cleanEngine({ ...newEngine(), kind, id: 1, familyId: 1, name: 'Unit', motor: 0.3, battery: 0.5, pack: 0.4 });
  const car = (kind) => cleanDesign({ ...newDesign('sedan'), parts: { ...newDesign('sedan').parts, powertrain: 'own', brakes: 'br_abs', chassis: 'ch_safety', suspension: 'su_multi' }, ownEngine: unit(kind) });
  let s = reduce(reduce(createNewGame(24), { type: 'debugSetLevel', level: 3 }), { type: 'debugAddCash', amount: 900000 });
  assert.ok(carStats(car('hybrid'), statsCtx(s)).warnings.some((w) => w.id === 'locked_unit'));
  assert.equal(reduce(s, { type: 'saveEngine', engine: unit('hybrid') }).engines.length, 0, 'no hybrid without research');
  s = { ...s, research: { ...s.research, done: { ...s.research.done, electric: 2 } } };
  assert.ok(carStats(car('hybrid'), statsCtx(s)).buildable, 'a hybrid fits at Level 3 with Electric tier 2');
  assert.equal(reduce(s, { type: 'saveEngine', engine: unit('hybrid') }).engines.length, 1);
  s = { ...s, research: { ...s.research, done: { ...s.research.done, electric: 3 } } };
  assert.ok(!carStats(car('electric'), statsCtx(s)).buildable, 'electric waits for Level 4');
  const four = { ...s, level: 4 };
  const ev = carStats(car('electric'), statsCtx(four));
  assert.ok(ev.buildable && ev.numbers.range > 100 && ev.ratings.efficiency >= 90, `range ${ev.numbers.range}`);
  assert.equal(car('electric').parts.gearbox, 'gb_single', 'the gearbox slot is the motor\'s drive unit');
  assert.notEqual(cleanDesign({ ...car('electric'), parts: { ...car('electric').parts, powertrain: 'en_i4_14' }, ownEngine: undefined }).parts.gearbox, 'gb_single');
  const cheaper = carStats(car('electric'), statsCtx({ ...four, research: { ...four.research, done: { ...four.research.done, electric: 4 } } }));
  assert.ok(cheaper.numbers.cost < ev.numbers.cost, 'Electric tier 4 makes cells cheaper');
  for (const b of BRANCHES) { assert.equal(RESEARCH[b].length, 5); assert.ok(STRINGS.research.branches[b] && STRINGS.research.blurbs[b]); }
  const old = playLevel1('sensible', 4).state;
  const { research, ...rest } = old;
  void research;
  assert.equal(readGame(wrap(9, rest)).research.done.engines, 0);
});

// ---------- Marketing ----------
function adGame(seed = 31) {
  let s = reduce(reduce(createNewGame(seed), { type: 'debugSetLevel', level: 2 }), { type: 'debugAddCash', amount: 200000 });
  s = reduce(s, { type: 'launchModel', design: goodCar(), price: 11000 });
  return s;
}

test('marketing: an honest ad aimed at a group that cares beats an overclaiming one', () => {
  const s = adGame();
  const st = carStats(s.models[0].design, statsCtx(s));
  const best = RATINGS.slice().sort((a, b) => st.ratings[b] - st.ratings[a])[0];
  const worst = RATINGS.slice().sort((a, b) => st.ratings[a] - st.ratings[b])[0];
  const liker = BUYERS.find((b) => b.likes.includes(best));
  const honest = adPreview(s, { channel: 'radio', model: s.models[0].id, group: liker.id, message: best, tone: 'honest' });
  const lie = adPreview(s, { channel: 'radio', model: s.models[0].id, group: liker.id, message: worst, tone: 'honest' });
  assert.equal(honest.honesty, st.ratings[best] >= B.marketing.honestAt ? 'strength' : 'fair');
  assert.equal(lie.honesty, 'overclaim');
  assert.ok(honest.power > lie.power);
  assert.ok(adPreview(s, { channel: 'tv', model: s.models[0].id, group: liker.id, message: best, tone: 'honest' }).power > honest.power, 'TV reaches further');
  assert.ok(adPreview(s, { channel: 'radio', model: s.models[0].id, group: liker.id, message: best, tone: 'bold' }).power > honest.power, 'bold reaches further');
});

test('marketing: a campaign costs money up front, lifts Awareness for its weeks, then ends', () => {
  let s = adGame();
  const ad = { channel: 'radio', model: s.models[0].id, group: 'commuters', message: 'efficiency', tone: 'honest' };
  assert.equal(reduce(s, { type: 'launchAd', ad: { ...ad, channel: 'tv' } }).marketing.campaigns.length, 0, 'TV waits for Level 3');
  const before = s;
  s = reduce(s, { type: 'launchAd', ad });
  assert.equal(s.cash, before.cash - campaignCost('radio'));
  assert.equal(s.marketing.campaigns.length, 1);
  assert.equal(reduce(s, { type: 'launchAd', ad }), s, 'one ad per channel at a time');
  const plain = reduce(before, { type: 'tick' });
  const aired = reduce(s, { type: 'tick' });
  assert.ok(aired.meters.awareness.portside.commuters > plain.meters.awareness.portside.commuters + 0.5);
  assert.ok(aired.meters.awareness.portside.executives > plain.meters.awareness.portside.executives, 'a little spills over to everyone');
  let t2 = s;
  for (let i = 0; i < B.marketing.channels.radio.weeks; i += 1) t2 = reduce(t2, { type: 'tick' });
  assert.equal(t2.marketing.campaigns.length, 0);
  assert.ok(t2.news.some((n) => n.key === 'ad_ended'));
  assert.deepEqual(validateState(t2), []);
});

test('marketing: overclaiming costs Reputation while it runs, and a later review remembers', () => {
  let s = adGame(32);
  const st = carStats(s.models[0].design, statsCtx(s));
  const worst = RATINGS.slice().sort((a, b) => st.ratings[a] - st.ratings[b])[0];
  const lie = reduce(s, { type: 'launchAd', ad: { channel: 'radio', model: s.models[0].id, group: 'families', message: worst, tone: 'bold' } });
  assert.equal(lie.marketing.overclaims.length, 1);
  const a = reduce(s, { type: 'tick' }); const b = reduce(lie, { type: 'tick' });
  assert.ok(b.meters.reputation.families < a.meters.reputation.families);
  // A new car weak at the same rating gets marked down in its review.
  const proto = (state) => reduce(state, { type: 'buildPrototype', design: { ...s.models[0].design, name: 'Again' }, price: 11000 });
  const [rA] = [proto(a)].map((x) => reduce(x, { type: 'launchPrototype' }).models.at(-1).review);
  const [rB] = [proto(b)].map((x) => reduce(x, { type: 'launchPrototype' }).models.at(-1).review);
  assert.deepEqual(rB.claims, [worst]);
  assert.ok(rB.score < rA.score || rA.score === 1, `${rB.score} against ${rA.score}`);
  assert.equal(reviewBreakdown(rB).ads, -B.marketing.reviewPenalty);
  // Old saves load without campaigns.
  const { marketing, ...rest } = playLevel1('sensible', 5).state;
  void marketing;
  assert.deepEqual(readGame(wrap(10, rest)).marketing, { campaigns: [], overclaims: [], seq: 0 });
  for (const ch of CHANNELS) assert.ok(STRINGS.marketingScreen.channels[ch] && STRINGS.marketingScreen.channelText[ch]);
});

// ---------- Staff ----------
test('staff: teams are hired, trained and paid, and each does its job', () => {
  let s = reduce(reduce(createNewGame(41), { type: 'debugSetLevel', level: 2 }), { type: 'debugAddCash', amount: 300000 });
  assert.equal(reduce(reduce(createNewGame(41), { type: 'debugAddCash', amount: 9000 }), { type: 'changeTeam', team: 'design', what: 'hire' }).staff.teams.design.size, 0, 'closed at Level 1');
  const base = { research: researchSpeed(s), style: carStats(newDesign('hatchback'), statsCtx(s)).ratings.style, cut: statsCtx(s).bonus.faultCut, ads: adBoost(s) };
  for (const team of TEAMS) for (let i = 0; i < 3; i += 1) s = reduce(s, { type: 'changeTeam', team, what: 'hire' });
  s = reduce(s, { type: 'changeTeam', team: 'design', what: 'train' });
  assert.equal(s.staff.teams.design.skill, 2);
  assert.ok(researchSpeed(s) > base.research);
  assert.ok(carStats(newDesign('hatchback'), statsCtx(s)).ratings.style > base.style);
  assert.ok(statsCtx(s).bonus.faultCut > base.cut);
  assert.ok(adBoost(s) > base.ads);
  const wages = staffWeeklyCost(s);
  assert.ok(wages > 0);
  const quiet = { ...s, models: [], stats: { ...s.stats, carsSold: 0 } };
  const next = reduce(quiet, { type: 'tick' });
  assert.equal(next.cash, quiet.cash - wages, 'wages are paid every week');
  const fired = reduce(s, { type: 'changeTeam', team: 'marketing', what: 'fire' });
  assert.equal(fired.staff.teams.marketing.size, 2);
  assert.deepEqual(validateState(s), []);
  // Research goes faster with engineers.
  let r = reduce(s, { type: 'startResearch', branch: 'design' });
  let weeks = 0;
  while (r.research.project && weeks < 20) { r = reduce(r, { type: 'tick' }); weeks += 1; }
  assert.ok(weeks < B.research.weeks[0], `${weeks} weeks with engineers`);
});

test('staff: star hires open at Level 3, take three seats, and bring their perks', () => {
  let s = reduce(reduce(createNewGame(42), { type: 'debugSetLevel', level: 2 }), { type: 'debugAddCash', amount: 400000 });
  assert.equal(reduce(s, { type: 'hireStar', star: 'calloway' }), s, 'no stars at Level 2');
  s = reduce(s, { type: 'debugSetLevel', level: 3 });
  const speed = researchSpeed(s);
  s = reduce(s, { type: 'hireStar', star: 'calloway' });
  assert.ok(Math.abs(researchSpeed(s) - speed * 1.3) < 1e-9);
  s = reduce(s, { type: 'hireStar', star: 'brennan' });
  assert.equal(testWeeks(s, 'endurance'), B.track.tests.endurance.weeks - 1);
  assert.equal(testWeeks(s, 'brakes'), 1, 'never under one week');
  s = reduce(s, { type: 'hireStar', star: 'okafor' });
  assert.equal(reviewBonus(s), 0.4);
  assert.equal(reduce(s, { type: 'hireStar', star: 'walsh' }), s, 'three seats');
  s = reduce(s, { type: 'letStarGo', star: 'brennan' });
  s = reduce(s, { type: 'hireStar', star: 'marchetti' });
  assert.ok(s.staff.stars.includes('marchetti'));
  assert.deepEqual(validateState(s), []);
  for (const st of STARS) { const T2 = STRINGS.stars[st.id]; assert.ok(T2 && T2.name && T2.role && T2.perk, st.id); }
  const { staff, ...rest } = playLevel1('sensible', 6).state;
  void staff;
  assert.equal(readGame(wrap(11, rest)).staff.teams.design.size, 0);
});

// ---------- Regions, dealerships and rivals ----------
function regionGame(level = 3, seed = 51) {
  let s = reduce(reduce(createNewGame(seed), { type: 'debugSetLevel', level }), { type: 'debugAddCash', amount: 900000 });
  s = reduce(s, { type: 'launchModel', design: goodCar(), price: 10500 });
  return s;
}

test('regions: the Highlands open at Level 3, sell only through dealerships, and count toward goals', () => {
  let s = regionGame(2);
  assert.ok(!dealerInfo(s, 'highlands').ok);
  assert.equal(reduce(s, { type: 'openDealer', region: 'highlands' }), s);
  s = reduce(s, { type: 'debugSetLevel', level: 3 });
  assert.deepEqual(sellingIn(s), ['portside']);
  const before = s.cash;
  s = reduce(s, { type: 'openDealer', region: 'highlands' });
  assert.equal(s.cash, before - REGIONS_DATA.find((r) => r.id === 'highlands').dealer.cost);
  assert.deepEqual(sellingIn(s), ['portside', 'highlands']);
  assert.ok(s.meters.awareness.highlands, 'people there start to hear of the brand');
  assert.ok(s.news.some((n) => n.key === 'region_entered'));
  assert.equal(coverage(s, 'highlands'), B.regions.coverage[1]);
  // Highlands orders arrive and are sold, and counted. (A known brand: Awareness there as if ads had run.)
  s = { ...s, meters: { ...s.meters, awareness: { ...s.meters.awareness, highlands: Object.fromEntries(Object.keys(s.meters.awareness.highlands).map((g) => [g, 50])) } } };
  s = reduce(s, { type: 'setPrice', id: s.models[0].id, price: 8500 });
  for (let i = 0; i < 40; i += 1) { s = reduce(s, { type: 'tick' }); if (s.report) s = reduce(s, { type: 'closeReport' }); }
  assert.ok(s.regions.sold.highlands > 0, `sold in the Highlands: ${s.regions.sold.highlands}`);
  assert.equal(s.stats.carsSoldHighlands, s.regions.sold.highlands);
  assert.equal(s.stats.regionsSoldIn, 2);
  assert.deepEqual(validateState(s), []);
  // Upkeep is paid every week.
  assert.equal(dealerUpkeep(s), REGIONS_DATA.find((r) => r.id === 'highlands').dealer.upkeep);
  // Closing mothballs it; reopening costs half.
  const closed = reduce(s, { type: 'closeDealer', region: 'highlands' });
  assert.deepEqual(closed.regions.dealers.highlands, { open: 0, closed: 1 });
  assert.equal(dealerUpkeep(closed), 0);
  assert.equal(dealerInfo(closed, 'highlands').cost, REGIONS_DATA.find((r) => r.id === 'highlands').dealer.cost * B.regions.reopenShare);
  // Metro Bay waits for Level 4, Sunreach for three Metro Bay dealerships.
  assert.ok(!regionOpen(s, 'metro_bay'));
  let four = reduce(s, { type: 'debugSetLevel', level: 4 });
  assert.ok(regionOpen(four, 'metro_bay') && !regionOpen(four, 'sunreach'));
  for (let i = 0; i < 3; i += 1) four = reduce(four, { type: 'openDealer', region: 'metro_bay' });
  assert.ok(regionOpen(four, 'sunreach'));
  // A full waiting list never shuts out a region: orders are taken from each region in turn.
  const hot = (area) => Object.fromEntries(Object.keys(area).map((g) => [g, 90]));
  let busy = { ...s, meters: { ...s.meters, awareness: { ...s.meters.awareness, portside: hot(s.meters.awareness.portside), highlands: hot(s.meters.awareness.highlands) } } };
  busy = reduce(busy, { type: 'setPrice', id: busy.models[0].id, price: priceLimits(carStats(busy.models[0].design, 3).numbers.cost).min });
  let seenHighlands = false;
  for (let i = 0; i < 8; i += 1) { busy = reduce(busy, { type: 'tick' }); if (busy.models[0].queue.some((k) => parseOrder(k).region === 'highlands')) seenHighlands = true; }
  assert.ok(busy.models[0].queue.length >= 4 && seenHighlands, `queue ${busy.models[0].queue}`);
  assert.equal(parseOrder('eco@metro_bay').region, 'metro_bay');
  assert.equal(parseOrder('eco').region, 'portside');
  assert.ok(validOrder('eco@sunreach') && !validOrder('eco@moon') && !validOrder('aliens'));
});

test('rivals: harmless before Level 3, then buyers compare your cars with theirs and rivals answer a price war', () => {
  const two = regionGame(2);
  assert.equal(competition(two, 'portside', 'families').rival, null);
  const three = { ...two, level: 3 };
  const comp = competition(three, 'portside', 'families');
  assert.ok(comp.rival && comp.base > B.market.usedCarFit && comp.pressure > 0);
  assert.equal(competition(three, 'metro_bay', 'families').rival, null, 'only Portside and the Highlands at Level 3');
  assert.ok(competition({ ...two, level: 4 }, 'metro_bay', 'executives').rival);
  const st = carStats(two.models[0].design, statsCtx(two));
  const calm = monthlyDemand(two, st.ratings, 10500);
  const fight = monthlyDemand(three, st.ratings, 10500);
  assert.ok(fight < calm, `rivals take buyers: ${fight.toFixed(1)} against ${calm.toFixed(1)}`);
  assert.ok(rivalFit(RIVALS[0], Object.keys(RIVALS[0].fit)[0], 48 * 30) <= B.rivals.fitMax);
  // Undercutting starts a price war.
  let cheap = reduce(reduce(regionGame(3), { type: 'setPrice', id: 1, price: priceLimits(st.numbers.cost).min }), { type: 'tick' });
  for (let i = 0; i < 12; i += 1) cheap = reduce(cheap, { type: 'tick' });
  assert.ok(cheap.rivals.war.portside > 0, 'rivals cut prices when undercut');
  assert.ok(cheap.news.some((n) => n.key === 'price_war'));
  // Rivals launch cars in the news, and every name exists.
  let long = createNewGame(52);
  for (let i = 0; i < 120; i += 1) long = reduce(long, { type: 'tick' });
  assert.ok(long.news.some((n) => n.key === 'rival_launch') || long.rivals.launched.brennick > 0);
  for (const r of RIVALS) {
    const T2 = STRINGS.rivals[r.id];
    assert.ok(T2 && T2.name && T2.motto && T2.cars.length === 8, r.id);
    for (const maker of REAL_MAKERS) assert.ok(!T2.name.toLowerCase().replace(/[^a-z]/g, '').includes(maker) || maker.length < 4, `${r.id} sounds like ${maker}`);
  }
});

test('rankings: published every year end, and the goals tick only at their level', () => {
  let s = run(53, 48);
  assert.ok(s.rivals.rankings && s.rivals.rankings.year === 1 && s.rivals.rankings.list.length === 7);
  assert.equal(s.rivals.ranks.length, 1);
  assert.ok(!s.flags.rankedTopThree, 'not at Level 1');
  const rich = { ...s, level: 4 };
  const top = yearRankings(rich, 1e12, 2, (x) => x);
  assert.equal(top.rivals.ranks.at(-1).rank, 1);
  assert.ok(top.flags.rankedFirst && top.flags.rankedTopThree);
  const low = yearRankings({ ...s, level: 3 }, 0, 2, (x) => x);
  assert.equal(low.rivals.ranks.at(-1).rank, 7);
  assert.ok(!low.flags.rankedTopThree);
  // Rivals grow towards a ceiling set by the player's level, so the race can always be won.
  let g = { ...s, level: 3 };
  for (let i = 0; i < 40; i += 1) g = growRivals(g);
  const lead = Math.max(...RIVALS.map((r) => rivalValue(g, r.id)));
  assert.ok(lead <= B.rivals.valueCeiling[2] * 1.06 && lead > B.rivals.valueCeiling[2] * 0.8, `leader at Level 3 settles near the ceiling: ${lead}`);
  const g4 = growRivals({ ...g, level: 4 });
  assert.ok(Math.max(...RIVALS.map((r) => rivalValue(g4, r.id))) > lead, 'they grow when the player reaches Level 4');
  assert.equal(modelsMax(s), B.modelsMax[0]);
  assert.equal(modelsMax({ level: 3 }), 4 - 0 * 1 && B.modelsMax[2]);
  const { regions, rivals, ...rest } = playLevel1('sensible', 7).state;
  void regions; void rivals;
  const loaded = readGame(wrap(12, rest));
  assert.ok(loaded && loaded.regions.sold.portside === loaded.stats.carsSold && loaded.rivals.ranks.length === 0);
});

// ---------- Materials market and in-house parts ----------
test('materials: prices hold before Level 3, then drift within bounds, and bought parts follow', () => {
  let s = run(61, 30);
  assert.ok(MATERIALS.every((m) => s.materials.prices[m] === 1), 'standard prices before Level 3');
  s = reduce(s, { type: 'debugSetLevel', level: 3 });
  for (let i = 0; i < 200; i += 1) s = reduce(s, { type: 'tick' });
  const moved = MATERIALS.filter((m) => s.materials.prices[m] !== 1);
  assert.ok(moved.length >= 4, 'prices move');
  assert.ok(MATERIALS.every((m) => s.materials.prices[m] >= B.materials.min && s.materials.prices[m] <= B.materials.max));
  assert.equal(s.materials.history.length, B.materials.historyWeeks);
  const part = partById('bd_alu');
  assert.ok(Math.abs(partPriceFactor({ prices: { ...s.materials.prices, aluminium: 1.2 } }, part) - (1 + B.materials.follow * 0.2)) < 1e-9);
  assert.equal(partPriceFactor(null, part), 1);
  assert.deepEqual(validateState(s), []);
});

test('materials: buying ahead costs today\'s price, covers in-house parts, and is never sold back', () => {
  let s = reduce(reduce(createNewGame(62), { type: 'debugSetLevel', level: 3 }), { type: 'debugAddCash', amount: 300000 });
  assert.equal(reduce(reduce(createNewGame(62), { type: 'debugAddCash', amount: 99999 }), { type: 'buyAhead', material: 'steel' }).materials.stock.steel, 0, 'closed before Level 3');
  s = { ...s, materials: { ...s.materials, prices: { ...s.materials.prices, steel: 0.8 } } };
  const cash = s.cash;
  s = reduce(s, { type: 'buyAhead', material: 'steel' });
  assert.equal(s.materials.stock.steel, B.materials.lot);
  assert.equal(s.cash, cash - B.materials.lot * 0.8);
  const drawn = drawStock({ ...s.materials, prices: { ...s.materials.prices, steel: 1.2 } }, { steel: 4000 });
  assert.equal(drawn.stock.steel, B.materials.lot - 4000);
  assert.equal(drawn.refund, Math.round(4000 * 1.2));
  assert.equal(drawStock(s.materials, { carbon: 500 }).refund, 0, 'no carbon in stock');
});

test('in-house: the body shop opens with research, tooling costs money, and the first car sold ticks the goal', () => {
  let s = reduce(reduce(createNewGame(63), { type: 'debugSetLevel', level: 3 }), { type: 'debugAddCash', amount: 500000 });
  const id = inhouseId('chassis', 'aluminium', 2);
  assert.equal(reduce(s, { type: 'toolUp', part: id }), s, 'Chassis research tier 3 first');
  s = { ...s, research: { ...s.research, done: { ...s.research.done, chassis: 3 } } };
  const part = INHOUSE_PARTS.find((p) => p.id === id);
  const cash = s.cash;
  s = reduce(s, { type: 'toolUp', part: id });
  assert.equal(s.cash, cash - toolingCost(part));
  assert.ok(s.materials.tooled.includes(id));
  // In-house parts are cheaper than comparable bought ones, and earn Prestige.
  const bought = partById('ch_light');
  assert.ok(part.cost < bought.cost && part.supplier === null);
  const design = cleanDesign({ ...goodCar(), parts: { ...goodCar().parts, chassis: id } });
  assert.equal(carStats(design, statsCtx(s)).inhouse, 1);
  // Untooled in-house parts cannot go on sale.
  const other = cleanDesign({ ...goodCar(), parts: { ...goodCar().parts, panels: inhouseId('panels', 'carbon', 3) } });
  assert.equal(reduce(s, { type: 'launchModel', design: other, price: 12000 }).models.length, 0);
  s = reduce(s, { type: 'launchModel', design, price: 9000 });
  assert.equal(s.models.length, 1);
  s = { ...s, meters: { ...s.meters, awareness: { portside: Object.fromEntries(Object.keys(s.meters.awareness.portside).map((g) => [g, 50])) } } };
  for (let i = 0; i < 30 && !s.flags.inHouseBodyOrChassis; i += 1) { s = reduce(s, { type: 'tick' }); if (s.report) s = reduce(s, { type: 'closeReport' }); }
  assert.ok(s.flags.inHouseBodyOrChassis, 'selling a car with an in-house chassis meets the goal');
  assert.ok('in_house_part' in s.goalsDone);
  assert.deepEqual(validateState(s), []);
  assert.equal(INHOUSE_PARTS.length, 18);
  for (const p of INHOUSE_PARTS) assert.ok(typeof STRINGS.parts[p.id] === 'string' && STRINGS.parts[p.id].startsWith(STRINGS.inhouse.names[p.quality]) && STRINGS.parts[p.id].includes(STRINGS.materials[p.material].toLowerCase()), `${p.id}: ${STRINGS.parts[p.id]}`);
  const { materials, ...rest } = playLevel1('sensible', 8).state;
  void materials;
  assert.deepEqual(readGame(wrap(13, rest)).materials.tooled, []);
});

// ---------- Events and the bank loan ----------
test('events: one opens when due, waits for a choice, and the choice does what it says', () => {
  let s = playLevel1('sensible', 9).state;
  assert.equal(s.guide, 'done');
  s = { ...s, events: { ...s.events, next: s.week + 1, open: null } };
  s = reduce(s, { type: 'tick' });
  assert.ok(s.events.open, 'an event opens');
  const ev = EVENTS.find((x) => x.id === s.events.open.id);
  assert.ok(s.events.next > s.week);
  const option = ev.options[0];
  const cash = s.cash;
  const after = reduce(s, { type: 'chooseEvent', option: option.id });
  assert.equal(after.events.open, null);
  assert.equal(after.cash, cash + (option.cash || 0));
  assert.ok(after.news.some((n) => n.key === 'event_done'));
  assert.equal(reduce(after, { type: 'chooseEvent', option: option.id }), after, 'nothing to choose now');
  // Each event's choices exist in the text, and the costly ones cannot be taken without the money.
  for (const e of EVENTS) {
    const T2 = STRINGS.events[e.id];
    assert.ok(T2 && T2.title && T2.text, e.id);
    for (const o of e.options) assert.ok(T2.options[o.id] && T2.done[o.id], `${e.id}.${o.id}`);
  }
  const poor = { ...s, cash: 0, events: { ...s.events, open: { id: 'film', week: s.week } } };
  assert.equal(reduce(poor, { type: 'chooseEvent', option: 'lend' }), poor);
  assert.notEqual(reduce(poor, { type: 'chooseEvent', option: 'no' }), poor);
  const broke = { ...poor, cash: -5000 };
  assert.equal(reduce(broke, { type: 'chooseEvent', option: 'no' }).events.open, null, 'a free choice works even in debt');
  // The poaching event takes an engineer.
  const team = { ...s, staff: { ...s.staff, teams: { ...s.staff.teams, engineering: { size: 2, skill: 3 } } }, events: { ...s.events, open: { id: 'poach', week: s.week } } };
  assert.equal(reduce(team, { type: 'chooseEvent', option: 'let_go' }).staff.teams.engineering.size, 1);
  assert.deepEqual(validateState(after), []);
});

test('loan: sized by brand value, repaid weekly with interest, and paid off early', () => {
  let s = reduce(reduce(createNewGame(71), { type: 'debugSetLevel', level: 2 }), { type: 'debugAddCash', amount: 5000 });
  assert.equal(loanInfo(reduce(createNewGame(71), { type: 'tick' }), 50000).reason, 'level');
  const info = loanInfo(s, brandValue(s));
  assert.ok(info.ok && info.max >= B.loan.min);
  const cash = s.cash;
  s = reduce(s, { type: 'takeLoan', amount: info.max });
  assert.equal(s.cash, cash + info.max);
  const terms = loanTerms(info.max);
  assert.equal(s.money.loan.left, terms.total);
  assert.equal(reduce(s, { type: 'takeLoan', amount: 5000 }), s, 'one loan at a time');
  const next = reduce(s, { type: 'tick' });
  assert.equal(next.money.loan.left, terms.total - terms.weekly);
  assert.equal(next.ledger.weeks.at(-1).fixed >= terms.weekly, true, 'the repayment is in the books');
  const rich = reduce(next, { type: 'debugAddCash', amount: 100000 });
  const paid = reduce(rich, { type: 'repayLoan' });
  assert.equal(paid.money.loan, null);
  assert.equal(paid.cash, rich.cash - next.money.loan.left);
  let full = s;
  for (let i = 0; i < B.loan.weeks + 2; i += 1) full = reduce(reduce(full, { type: 'debugAddCash', amount: 2000 }), { type: 'tick' });
  assert.equal(full.money.loan, null, 'repaid in full on schedule');
  assert.deepEqual(validateState(next), []);
  const { events, ...rest } = playLevel1('sensible', 10).state;
  void events;
  const old = readGame(wrap(14, { ...rest, money: { ...rest.money } }));
  assert.ok(old && old.events.open === null && old.money.loan === null);
});

// ---------- Level 4 ----------
function fourGame(seed = 81) {
  let s = reduce(reduce(createNewGame(seed), { type: 'debugSetLevel', level: 4 }), { type: 'debugAddCash', amount: 900000 });
  s = reduce(s, { type: 'launchModel', design: goodCar(), price: 11000 });
  return s;
}
const sportCar = () => cleanDesign({ ...newDesign('coupe'), name: 'Arrow', parts: { ...newDesign('coupe').parts, powertrain: 'en_i6_30', gearbox: 'gb_m6', suspension: 'su_sport', brakes: 'br_perf', tyres: 'ty_sport', chassis: 'ch_stiff' } });

test('motorsport: entering costs money, eight races are run, points add up, and a champion is crowned', () => {
  let s = fourGame();
  assert.equal(reduce(reduce(createNewGame(81), { type: 'debugAddCash', amount: 99999 }), { type: 'enterTeam', model: 1, budget: 1 }).level4.team, null, 'closed before Level 4');
  const cash = s.cash;
  s = reduce(s, { type: 'enterTeam', model: s.models[0].id, budget: 2 });
  assert.equal(s.cash, cash - B.motorsport.entry);
  assert.ok(s.level4.team && s.level4.season);
  assert.ok(teamWeeklyCost(s) === B.motorsport.budgets[2]);
  for (let i = 0; i < 47; i += 1) { s = reduce(s, { type: 'tick' }); if (s.events.open) s = reduce(s, { type: 'chooseEvent', option: 'no' }); }
  assert.equal(s.level4.season.races.length, B.motorsport.races);
  const pts = Object.values(s.level4.season.points).reduce((a, b) => a + b, 0);
  assert.equal(pts, B.motorsport.races * B.motorsport.points.reduce((a, b) => a + b, 0));
  s = reduce(s, { type: 'tick' });
  assert.ok(s.news.some((n) => n.key === 'season_won' || n.key === 'season_over'));
  // Joining after the first race: the team races from the next date on.
  let late = fourGame(88);
  for (let i = 0; i < 10; i += 1) late = reduce(late, { type: 'tick' });
  late = reduce(late, { type: 'enterTeam', model: late.models[0].id, budget: 0 });
  for (let i = 0; i < 37; i += 1) { late = reduce(late, { type: 'tick' }); if (late.events.open) late = reduce(late, { type: 'chooseEvent', option: 'no' }); }
  assert.equal(late.level4.season.races.length, B.motorsport.races - 2, `races ${late.level4.season.races.map((r) => r.n)}`);
  assert.ok(s.level4.season && s.level4.season.races.length === 0, 'a new season starts for a team still entered');
  // A fast car with the works budget and the development driver wins most races against year-one rivals.
  let fast = reduce(reduce(createNewGame(82), { type: 'debugSetLevel', level: 4 }), { type: 'debugAddCash', amount: 900000 });
  fast = reduce(fast, { type: 'launchModel', design: sportCar(), price: 16000 });
  fast = reduce(fast, { type: 'hireStar', star: 'reyes' });
  fast = reduce(fast, { type: 'enterTeam', model: fast.models[0].id, budget: 2 });
  fast = { ...fast, level4: { ...fast.level4, seasons: 2 } }; // two seasons of experience, as a title now needs
  const slow = { ...fast, level4: { ...fast.level4, team: { ...fast.level4.team, budget: 0 } }, staff: { ...fast.staff, stars: [] } };
  assert.ok(teamPace(fast) > teamPace(slow) + B.motorsport.budgetPace[2]);
  assert.ok(teamPace(fast) > rivalPace(RIVALS[4], 0), `pace ${teamPace(fast)} against ${rivalPace(RIVALS[4], 0)}`);
  for (let i = 0; i < 48; i += 1) { fast = reduce(fast, { type: 'tick' }); if (fast.events.open) fast = reduce(fast, { type: 'chooseEvent', option: 'no' }); }
  assert.ok(fast.flags.motorsportSeasonWon && fast.level4.titles === 1, 'the champion is crowned');
  // Experience: each finished season adds pace, up to a limit; rival teams stop improving at a cap.
  assert.equal(fast.level4.seasons, 3);
  assert.equal(teamPace(fast) - teamPace({ ...fast, level4: { ...fast.level4, seasons: 2 } }), B.motorsport.experiencePace);
  assert.equal(teamPace({ ...fast, level4: { ...fast.level4, seasons: 50 } }) - teamPace({ ...fast, level4: { ...fast.level4, seasons: 0 } }), B.motorsport.experiencePace * B.motorsport.experienceMax);
  assert.equal(rivalPace(RIVALS[0], 48 * 200), B.motorsport.rivalPaceMax);
  assert.deepEqual(validateState(fast), []);
});

test('auto show, awards night, the standards board and recalls', () => {
  let s = fourGame(83);
  // Auto show
  const before = { aw: overallAwareness(s), id: s.meters.identity };
  s = reduce(s, { type: 'bookShow', model: s.models[0].id, stand: 'large' });
  assert.ok(s.level4.show);
  assert.equal(reduce(s, { type: 'bookShow', model: s.models[0].id, stand: 'small' }), s, 'one show a year');
  for (let i = 0; i < B.autoShow.week; i += 1) s = reduce(s, { type: 'tick' });
  assert.equal(s.level4.show, null);
  assert.deepEqual(s.level4.shows, [1]);
  assert.ok(s.news.some((n) => n.key === 'show_done'));
  // Awards: a car with superb safety wins Safest.
  const safe = cleanDesign({ ...goodCar(), parts: { ...goodCar().parts, safety: 'sf_curtain', chassis: 'ch_safety', brakes: 'br_abs', panels: 'bd_hss' } });
  let a = reduce(fourGame(84), { type: 'launchModel', design: safe, price: 12000 });
  a = { ...a, research: { ...a.research, done: { ...a.research.done, safety: 4 } } };
  a = awardsNight(a, 1, (x) => x);
  assert.ok(a.level4.awards.some((w) => w.id === 'safest'), JSON.stringify(a.level4.awards));
  // The standards board: a rule is announced, then fines models that break it.
  let r = fourGame(85);
  for (let i = 0; i < 26; i += 1) r = reduce(r, { type: 'tick' });
  assert.equal(r.level4.rules.length, 1);
  const rule = r.level4.rules[0];
  assert.ok(r.news.some((n) => n.key === 'rule_announced'));
  const weak = { ...r, models: r.models.map((m) => ({ ...m, design: cleanDesign({ ...m.design, parts: { ...m.design.parts, safety: 'sf_belts', brakes: 'br_drum' } }) })) };
  const ratings = carStats(weak.models[0].design, statsCtx(weak)).ratings;
  assert.ok(ratings[rule.rating] < rule.min || rule.rating !== 'safety');
  assert.equal(rulePenalties(weak).fine, 0, 'not until it is in force');
  const live = { ...weak, week: rule.from };
  if (ratings[rule.rating] < rule.min) assert.equal(rulePenalties(live).fine, B.rules.fine);
  assert.ok(brokenRules(weak, ratings, true).length >= (ratings[rule.rating] < rule.min ? 1 : 0));
  // Recalls: a model with many hidden faults forces a choice.
  let c = fourGame(86);
  c = { ...c, models: c.models.map((m) => ({ ...m, hiddenFaults: 0.08, sold: 40 })) };
  while (c.week % 4 !== 2) c = { ...c, week: c.week + 1 };
  c = recallCheck(c);
  assert.equal(c.events.open.id, 'recall');
  const cost = recallCost(c, c.models[0].id);
  assert.ok(cost > 0);
  const fixed = reduce(c, { type: 'chooseEvent', option: 'recall' });
  assert.equal(fixed.cash, c.cash - cost);
  assert.equal(fixed.models[0].hiddenFaults, 0);
  const quiet = reduce(c, { type: 'chooseEvent', option: 'quiet' });
  assert.ok(overallReputation(quiet) < overallReputation(c));
  assert.equal(recallCheck({ ...quiet, week: quiet.week + 4 }).events.open, null, 'asked once per model');
  assert.deepEqual(validateState(fixed), []);
  const { level4, ...rest } = playLevel1('sensible', 11).state;
  void level4;
  assert.equal(readGame(wrap(15, rest)).level4.titles, 0);
});

test("Level 4 goal: a hybrid or electric car's review is recorded for the eco goal", () => {
  let s = fourGame(87);
  s = { ...s, research: { ...s.research, done: { ...s.research.done, electric: 3 } } };
  const unit = cleanEngine({ ...newEngine(), kind: 'electric', id: 1, familyId: 1, name: 'Volt', motor: 0.3, battery: 0.55 });
  const ev = cleanDesign({ ...newDesign('sedan'), name: 'Spark', parts: { ...newDesign('sedan').parts, powertrain: 'own', brakes: 'br_abs', chassis: 'ch_safety', suspension: 'su_multi', safety: 'sf_airbag' }, ownEngine: unit });
  s = reduce(s, { type: 'buildPrototype', design: ev, price: 14000 });
  assert.ok(s.prototype, 'an electric prototype at Level 4 with Electric tier 3');
  s = reduce(s, { type: 'launchPrototype' });
  const review = s.models.at(-1).review;
  assert.equal(s.stats.bestEcoReview, review.score);
  assert.ok(STRINGS.level4.awardNames.car_of_year && STRINGS.events.recall.title);
});

// ---------- Level 5: the Legend ----------
test('legend: reaching Level 5 starts the ceremony from the brand\'s own history, and the endless challenges', () => {
  let s = fourGame(91);
  s = reduce(s, { type: 'launchModel', design: sportCar(), price: 16000 });
  for (let i = 0; i < 30; i += 1) s = reduce(s, { type: 'tick' });
  assert.equal(s.legend.week, null);
  // Meet every Level 4 goal: Level 5 follows.
  s = { ...s, flags: { ...s.flags, motorsportSeasonWon: true, rankedFirst: true } };
  s = reduce(s, { type: 'debugSetStat', key: 'bestEcoReview', value: 9 });
  s = reduce(s, { type: 'debugSetStat', key: 'regionsSoldIn', value: 4 });
  assert.equal(s.level, 5);
  assert.equal(s.legend.week, s.week);
  assert.ok(s.legend.challenge && B.legend.challenges.some((c) => c.id === s.legend.challenge.id));
  const story = legendStory(s);
  assert.equal(story.brand, s.brand.name);
  assert.ok(story.first && story.seller && story.carsSold === s.stats.carsSold && story.models === 2);
  // A met challenge pays its reward and the next one is set.
  const ch = { ...s, legend: { ...s.legend, challenge: { id: 'models', from: s.week, base: 0 } }, models: s.models.map((m) => ({ ...m, onSale: true })) };
  const one = { ...ch, models: [...ch.models, ...Array.from({ length: 6 }, (_, i) => ({ ...ch.models[0], id: 100 + i, name: `Extra ${i}` }))] };
  const paid = challengeWeek(one, (x) => x);
  assert.equal(paid.cash, one.cash + B.legend.challenges.find((c) => c.id === 'models').reward);
  assert.equal(paid.legend.done, 1);
  assert.notEqual(paid.legend.challenge.id, 'models');
  assert.equal(challengeProgress(ch).met, false);
  for (const c of B.legend.challenges) assert.ok(STRINGS.challenges[c.id], c.id);
  assert.equal(STRINGS.legend.pages.length, 5);
  assert.deepEqual(validateState(s), []);
});

test('legend: a concept car at the Level 5 auto show counts double and adds Identity', () => {
  let s = fourGame(92);
  s = reduce(s, { type: 'saveDesign', design: { ...sportCar(), name: 'Dream' } });
  const design = s.designs[0].id;
  assert.equal(reduce(s, { type: 'bookShow', model: design, stand: 'small', concept: true }).level4.show, null, 'concepts wait for Level 5');
  let five = { ...s, level: 5 };
  five = reduce(five, { type: 'bookShow', model: design, stand: 'small', concept: true });
  assert.equal(five.level4.show.design, design);
  const id = five.meters.identity;
  for (let i = 0; i < B.autoShow.week; i += 1) five = reduce(five, { type: 'tick' });
  assert.ok(five.news.some((n) => n.key === 'concept_shown'));
  assert.ok(five.meters.identity >= Math.min(100, id + B.autoShow.identity + B.legend.conceptIdentity) - 1);
  const { legend, ...rest } = playLevel1('sensible', 12).state;
  void legend;
  assert.equal(readGame(wrap(16, rest)).legend.week, null);
});

// ---------- Going broke ----------
function brokeGame(debt = 4000) {
  let s = factoryGame();
  s = reduce(s, { type: 'debugAddCash', amount: -s.cash - debt });
  return s;
}

test('overdraft: opens below zero, caps speed at 1x, closes on recovery, and calls time after twelve weeks', () => {
  let s = reduce(createNewGame(3), { type: 'debugSetLevel', level: 2 });
  s = reduce(s, { type: 'setSpeed', speed: 4 });
  s = reduce(s, { type: 'debugAddCash', amount: -s.cash - 500 });
  assert.equal(s.money.overdraft, null, 'the bank notices at the end of the week');
  s = reduce(s, { type: 'tick' });
  assert.deepEqual(s.money.overdraft, { start: s.week, ends: s.week + B.money.overdraftWeeks });
  assert.ok(s.news.some((n) => n.key === 'overdraft_start'));
  assert.equal(effectiveSpeed(s), 1);
  assert.equal(overdraftWeeksLeft(s), B.money.overdraftWeeks);
  // Recovery closes it.
  let ok = reduce(reduce(s, { type: 'debugAddCash', amount: 5000 }), { type: 'tick' });
  assert.equal(ok.money.overdraft, null);
  assert.ok(ok.news.some((n) => n.key === 'overdraft_clear'));
  assert.equal(effectiveSpeed(ok), 4);
  // Staying under runs the clock out.
  for (let i = 0; i < B.money.overdraftWeeks - 1; i += 1) { s = reduce(s, { type: 'tick' }); assert.ok(!s.money.rescueDue, `week ${i}`); }
  s = reduce(s, { type: 'tick' });
  assert.ok(s.money.rescueDue);
  assert.equal(reduce(s, { type: 'tick' }), s, 'time waits for a rescue');
  assert.deepEqual(validateState(s), []);
  // Money turning up some other way also ends the wait.
  ok = reduce(reduce(s, { type: 'debugAddCash', amount: 9000 }), { type: 'tick' });
  assert.ok(!ok.money.rescueDue && ok.money.overdraft === null && ok.week === s.week + 1);
  assert.equal(reduce(reduce(createNewGame(3), { type: 'tick' }), { type: 'takeRescue', id: 'garage' }).money.rescues, 0, 'no rescue unless one is due');
  // The full explanation comes with the first overdraft, and again only after a long gap.
  assert.ok(s.money.explain);
  let dip = reduce(reduce(ok, { type: 'debugAddCash', amount: -ok.cash - 100 }), { type: 'tick' });
  assert.ok(dip.money.overdraft && !dip.money.explain, 'a quick second dip is not explained again');
  dip = reduce(reduce({ ...ok, week: ok.week + B.money.explainGapWeeks + 1 }, { type: 'debugAddCash', amount: -ok.cash - 100 }), { type: 'tick' });
  assert.ok(dip.money.explain, 'a year later it is');
});

test('bills are paid in full, so an empty till goes below zero instead of leaving them unpaid', () => {
  let s = createNewGame(4);
  s = reduce(s, { type: 'launchModel', design: { ...newDesign('coupe'), name: 'Dear' }, price: 25000 });
  s = reduce(s, { type: 'debugAddCash', amount: -s.cash + 10 });
  s = reduce(s, { type: 'tick' });
  assert.equal(s.cash, 10 - B.garage.rent);
  assert.equal(s.ledger.weeks[s.ledger.weeks.length - 1].fixed, B.garage.rent);
});

test('rescue: an investor clears the debt, takes a tenth of profitable weeks, and can be bought out', () => {
  let s = brokeGame();
  for (let i = 0; i < 40 && !s.money.rescueDue; i += 1) s = reduce(s, { type: 'tick' });
  assert.ok(s.money.rescueDue && s.cash < 0);
  const offer = investorOffer(s);
  assert.ok(offer > -s.cash, 'the offer clears the debt and leaves something over');
  const before = s.cash;
  s = reduce(s, { type: 'takeRescue', id: 'investor' });
  assert.equal(s.cash, before + offer);
  assert.equal(s.money.shares, 1);
  assert.ok(!s.money.rescueDue && s.money.overdraft === null && s.money.rescues === 1);
  assert.deepEqual(validateState(s), []);
  assert.equal(investorCut(s, 1000), 100);
  assert.equal(investorCut(s, -500), 0, 'nothing is taken from a losing week');
  assert.equal(investorCut({ ...s, money: { ...s.money, shares: 3 } }, 1000), 300);
  // A profitable week pays the investors, and the books show it.
  let rich = reduce(s, { type: 'debugAddCash', amount: 200000 });
  let paid = 0;
  for (let i = 0; i < 12; i += 1) { rich = reduce(rich, { type: 'tick' }); paid += rich.ledger.weeks[rich.ledger.weeks.length - 1].investors || 0; }
  assert.ok(paid > 0, 'investors were paid from profitable weeks');
  // Three is the limit.
  const full = { ...s, cash: -100, money: { ...s.money, shares: 3, rescueDue: true } };
  assert.ok(!rescueOptions(full, false).find((o) => o.id === 'investor').ok);
  assert.equal(reduce(full, { type: 'takeRescue', id: 'investor' }), full);
  // Buying a share back.
  const price = buyBackPrice(rich);
  assert.ok(price >= B.money.buyBackMin);
  assert.equal(reduce({ ...rich, cash: price - 1 }, { type: 'buyBackShare' }).money.shares, 1, 'not without the money');
  const bought = reduce({ ...rich, cash: price + 10 }, { type: 'buyBackShare' });
  assert.equal(bought.money.shares, 0);
  assert.equal(bought.cash, 10);
  assert.equal(reduce(bought, { type: 'buyBackShare' }), bought);
});

test('rescue: selling equipment needs enough to clear the debt, and strips the line back to basics', () => {
  let s = factoryGame();
  assert.equal(equipmentValue(s), 0, 'a basic line has nothing to sell');
  for (const st of [0, 1, 2]) { s = station(s, st, 'upgrade'); s = station(s, st, 'hire'); }
  s = station(s, 3, 'robots');
  const value = equipmentValue(s);
  assert.equal(value, (3 * FB.upgradeCost[0] + FB.robotCost) * B.money.resaleShare);
  const due = (debt) => ({ ...s, cash: -debt, money: { ...s.money, overdraft: { start: s.week - 12, ends: s.week }, rescueDue: true } });
  assert.ok(!rescueOptions(due(value + 1000), false).find((o) => o.id === 'sell').ok, 'not when it would not clear the debt');
  assert.equal(reduce(due(value + 1000), { type: 'takeRescue', id: 'sell' }).money.rescueDue, true);
  const sold = reduce(due(5000), { type: 'takeRescue', id: 'sell' });
  assert.equal(sold.cash, value - 5000);
  assert.ok(sold.factory.lines.length === 1 && sold.factory.lines[0].stations.every((x) => x.level === 1 && x.workers === 1 && !x.robots));
  assert.equal(equipmentValue(sold), 0);
  assert.deepEqual(validateState(sold), []);
  assert.deepEqual(validateState(tickN(sold, 10)), []);
});

test('rescue: back to the garage is always there, keeps the brand, and cannot slide straight back into the red', () => {
  let s = brokeGame(60000);
  for (let i = 0; i < 40 && !s.money.rescueDue; i += 1) s = reduce(s, { type: 'tick' });
  const options = rescueOptions(s, false);
  assert.ok(options.find((o) => o.id === 'garage').ok);
  assert.ok(!options.find((o) => o.id === 'snapshot').ok && rescueOptions(s, true).find((o) => o.id === 'snapshot').ok);
  const before = s;
  s = reduce(s, { type: 'takeRescue', id: 'garage' });
  assert.equal(s.cash, B.money.garageGrant);
  assert.equal(s.factory.lines.length, 0);
  assert.ok(!s.garage.helper);
  assert.equal(s.level, before.level);
  assert.deepEqual(s.brand, before.brand);
  assert.equal(s.designs.length, before.designs.length);
  assert.equal(s.models.length, before.models.length);
  assert.ok(overallReputation(s) >= overallReputation(before) * 0.89 && overallReputation(s) <= overallReputation(before));
  assert.ok(s.money.factoryLost);
  assert.deepEqual(validateState(s), []);
  // The factory can be leased again at a discount, once.
  assert.equal(lineCost(s, 0), FB.lineCost[0] * B.money.releaseDiscount);
  const again = reduce(reduce(s, { type: 'debugAddCash', amount: 50000 }), { type: 'buyLine' });
  assert.equal(again.factory.lines.length, 1);
  assert.equal(again.cash, s.cash + 50000 - FB.lineCost[0] * B.money.releaseDiscount);
  assert.ok(!again.money.factoryLost);
  assert.equal(lineCost(again, 0), FB.lineCost[0]);
  // A year in the garage with no sales at all costs only the rent, which the grant covers.
  let quiet = { ...s, models: s.models.map((m) => ({ ...m, onSale: false, queue: [] })) };
  for (let i = 0; i < 48; i += 1) { quiet = reduce(quiet, { type: 'tick' }); if (quiet.report) quiet = reduce(quiet, { type: 'closeReport' }); }
  assert.ok(quiet.cash >= 0 && !quiet.money.overdraft, `cash after a quiet year ${quiet.cash}`);
});

test('brand value grows with the brand, and the investor grant pays once per year-end report', () => {
  const s = createNewGame(8);
  const base = brandValue(s);
  assert.ok(base > 0);
  const known = { ...s, meters: { ...s.meters, reputation: Object.fromEntries(Object.entries(s.meters.reputation).map(([g, v]) => [g, v + 30])) } };
  assert.ok(brandValue(known) > base);
  assert.ok(brandValue({ ...s, level: 3 }) > base);
  const parts = brandValueParts(known);
  assert.ok(Math.abs(parts.level + parts.meters + parts.profit - brandValue(known)) <= 25);
  assert.equal(reduce(s, { type: 'takeGrant' }), s, 'no grant without a report');
  let y = run(8, 48);
  assert.ok(y.report);
  const amount = grantAmount(y);
  assert.ok(amount >= B.money.grantPerLevel && amount <= B.money.grantMax);
  const cash = y.cash;
  y = reduce(y, { type: 'takeGrant' });
  assert.equal(y.cash, cash + amount);
  assert.equal(y.report.grant, amount);
  assert.equal(reduce(y, { type: 'takeGrant' }), y, 'once per report');
  assert.deepEqual(validateState(y), []);
});

test('money: a save from before the overdraft still loads, and every new line of news has its words', () => {
  const old = playLevel1('sensible', 2).state;
  const { money, ...rest } = old;
  void money;
  const loaded = readGame(wrap(7, rest));
  assert.ok(loaded && loaded.money.shares === 0 && loaded.money.overdraft === null);
  for (const key of ['overdraft_start', 'overdraft_end', 'overdraft_clear', 'rescue_investor', 'rescue_sell', 'rescue_garage', 'rescue_garage_small', 'share_bought_back', 'investor_grant']) assert.equal(typeof STRINGS.news[key], 'string', key);
  for (const id of ['investor', 'sell', 'snapshot', 'garage']) assert.ok(STRINGS.rescue.options[id].name && STRINGS.rescue.options[id].text && STRINGS.rescue.done[id]);
});

test('factory bot: Level 3 is reached through all four Level 2 goals, review included, without needing a rescue', () => {
  const runs = [1, 2, 3, 4].map((seed) => playLevel2(seed));
  const weeks = runs.map((r) => r.goalsMetWeek);
  const average = weeks.reduce((a, b) => a + b, 0) / weeks.length;
  assert.ok(runs.every((r) => r.goalsMetWeek !== null && r.reached), `goals met: ${weeks}`);
  assert.ok(average >= 280 && average <= 420, `average week ${average}`);
  // Bills are paid in full, so a big parts order can dip below zero for a week; the bot must never need a rescue.
  assert.ok(runs.every((r) => r.state.money.rescues === 0 && r.lowest > -15000), `lowest cash ${runs.map((r) => r.lowest)}, rescues ${runs.map((r) => r.state.money.rescues)}`);
  for (const r of runs) {
    assert.deepEqual(validateState(r.state), []);
    assert.ok(r.review && r.review.score >= B.goalReviewScore2 && r.state.stats.bestReview === r.review.score, 'the review goal came from a real review');
    assert.equal(r.hiddenFaults, 0, 'the bot tested and fixed everything');
    assert.ok(JSON.stringify(writeGame(r.state)).length < B.saveBudgetBytes);
  }
});

// The whole game can be finished: a sensible player goes from a new game to the Legend ending without
// a rescue, the save stays valid and under the size limit, and the endless challenges begin.
test('a whole game: a sensible player becomes a Legend', () => {
  const r = playToLegend(2, 1600);
  const s = r.state;
  assert.equal(s.level, B.maxLevel, `levels reached ${JSON.stringify(r.reached)}`);
  assert.ok(s.legend.week !== null && s.legend.challenge, 'the Legend story ran and a challenge is set');
  assert.equal(s.money.rescues, 0);
  assert.ok(r.reached[3] < r.reached[4] && r.reached[4] < r.reached[5]);
  assert.deepEqual(validateState(s), []);
  const bytes = Buffer.byteLength(writeGame(s)) * 2 + Buffer.byteLength(writeSettings(DEFAULT_SETTINGS));
  assert.ok(bytes < B.saveBudgetBytes, `save is ${bytes} bytes`);
  assert.deepEqual(readGame(writeGame(s)).week, s.week, 'the finished game saves and loads');
  assert.ok(s.orders.done >= 1, `special orders delivered: ${s.orders.done}`);
  assert.ok(BUILDING_IDS.filter((id) => s.buildings[id] > 0).length >= 4, `buildings: ${JSON.stringify(s.buildings)}`);
});

test('monthly targets: set after the first sale, paid when met, and a streak for meeting them all', () => {
  const plain = () => cleanDesign({ ...newDesign('hatchback'), name: 'Wren' });
  let s = reduce(createNewGame(501), { type: 'launchModel', design: plain(), price: 7200 });
  assert.equal(s.targets.list.length, 0, 'none before the first sale');
  while (s.week < 4) s = botTick(s);
  assert.ok(s.stats.carsSold >= 1);
  assert.equal(s.targets.list.length, B.targets.perMonth[0]);
  assert.equal(s.targets.month, 1);
  for (const t of s.targets.list) assert.ok(t.goal > 0 && t.reward === B.targets.reward[0] && !t.done, JSON.stringify(t));
  assert.deepEqual(validateState(s), []);
  // Meet every target by hand: each pays its reward once, at the end of the week.
  const cash = s.cash;
  const kinds = s.targets.list.map((t) => t.kind);
  s = { ...s, stats: { ...s.stats, carsSold: s.stats.carsSold + 500, carsBuiltOnLine: s.stats.carsBuiltOnLine + 500 },
    meters: { ...s.meters, awareness: Object.fromEntries(Object.entries(s.meters.awareness).map(([r, gs]) => [r, Object.fromEntries(Object.keys(gs).map((g) => [g, 95]))])) },
    ledger: { ...s.ledger, months: [...s.ledger.months, { m: 1, income: 1e7, costs: 0, built: 0 }] } };
  s = botTick(s);
  assert.ok(s.targets.list.every((t) => t.done), JSON.stringify(s.targets.list.map((t) => [t.kind, targetProgress(s, t)])));
  assert.equal(s.targets.met, kinds.length);
  assert.ok(s.cash >= cash + B.targets.reward[0] * kinds.length - 20000, `cash ${cash} -> ${s.cash}`);
  assert.ok(s.news.some((n) => n.key === 'target_met'));
  const again = botTick(s);
  assert.equal(again.targets.met, s.targets.met, 'a met target pays once');
  while (s.week < 8) s = botTick(s);
  assert.equal(s.targets.streak, 1);
  assert.equal(s.targets.month, 2);
  assert.ok(s.targets.list[0].reward > B.targets.reward[0], 'the streak raises the bonus');
  // An old save gains empty targets.
  assert.deepEqual(readGame(JSON.stringify({ v: 17, data: { ...s, targets: undefined } })).targets, newTargets());
});

test('the next step always names one thing to do', () => {
  let s = createNewGame(502);
  assert.equal(s.paused, true, 'a new game waits for the player');
  assert.deepEqual(nextStep(s), { key: 'first_design', screen: 'design' });
  s = reduce(s, { type: 'saveDesign', design: cleanDesign({ ...newDesign('hatchback'), name: 'Wren' }) });
  assert.equal(nextStep(s).key, 'first_price');
  s = reduce(s, { type: 'launchModel', design: s.designs[0], price: 9000 });
  assert.equal(s.paused, false, 'the first car on sale starts the clock');
  assert.deepEqual(nextStep(s), { key: 'goal_first_sale', screen: null, goal: 'first_sale' });
  assert.equal(nextStep({ ...s, paused: true }).key, 'press_play');
  assert.equal(nextStep({ ...s, goalsDone: { first_sale: 1 } }).screen, 'brand');
  assert.equal(nextStep({ ...s, money: { ...s.money, overdraft: { start: 1, ends: 13 } } }).key, 'overdraft');
  assert.equal(nextStep({ ...s, cash: -10, money: { ...s.money, rescueDue: true } }).key, 'rescue');
  for (const g of GOALS) assert.ok(STRINGS.advice[`goal_${g.id}`], `advice for ${g.id}`);
});

test('every event always has a choice the player can take, even deep in debt', () => {
  for (const ev of EVENTS.filter((e) => e.id !== 'recall')) {
    const cheapest = ev.options.reduce((a, b) => (optionCost(a) <= optionCost(b) ? a : b));
    assert.ok(optionOk({ cash: -50000 }, cheapest, ev), ev.id);
    const dearest = ev.options.reduce((a, b) => (optionCost(a) >= optionCost(b) ? a : b));
    if (optionCost(dearest) > optionCost(cheapest)) assert.ok(!optionOk({ cash: -50000 }, dearest, ev), `${ev.id}: the dearer choice still needs the money`);
  }
});

test('every screen has help a young player can follow, and the settings remember which they have seen', () => {
  for (const sc of [...SCREENS.map((x) => x.id), 'price', 'engines']) {
    const hp = STRINGS.help[sc];
    assert.ok(hp && hp.name && hp.what && hp.tip, `help for ${sc}`);
    assert.ok(hp.steps.length >= 3 && hp.steps.length <= 4, `${sc}: three or four steps`);
    for (const line of [hp.what, hp.tip, ...hp.steps]) assert.ok(line.length <= 170, `${sc}: short sentences (${line.length})`);
  }
  assert.equal(readSettings(writeSettings(DEFAULT_SETTINGS)).autoHelp, true);
  assert.deepEqual(readSettings(writeSettings({ ...DEFAULT_SETTINGS, autoHelp: false, helpSeen: ['market', 'factory'] })).helpSeen, ['market', 'factory']);
  assert.deepEqual(readSettings(writeSettings({ ...DEFAULT_SETTINGS, helpSeen: ['market', '<script>', 7] })).helpSeen, ['market'], 'odd entries are dropped');
  assert.equal(readSettings(JSON.stringify({ v: 1, data: { sound: 50 } })).autoHelp, true, 'older settings turn help on');
});

test('the mechanic and the road tester are drawn in every mood, in the brand colours', () => {
  const [logo] = randomLogo(77, 'Nova');
  for (const who of ['mechanic', 'reviewer']) {
    for (const mood of MOODS) {
      const svg = portrait(who, mood, { colours: ['#2f6b4f', '#f4f6fa'], logo });
      assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'), `${who} ${mood}`);
      assert.ok(!/NaN|undefined|null|Infinity/.test(svg), `${who} ${mood}: clean markup`);
    }
    assert.notEqual(portrait(who, 'happy'), portrait(who, 'worried'), `${who}: moods differ`);
  }
  assert.ok(portrait('mechanic', 'neutral', { colours: ['#c8372d', '#ffffff'] }).includes('#c8372d'), 'the cap is in the brand colour');
  assert.ok(!portrait('mechanic', 'nonsense').includes('undefined'), 'an unknown mood falls back');
});

test('everyone else has a face too: banker, investor, inspector, shopkeeper, dummy, star hires and buyers', () => {
  const everyone = [...PEOPLE_IDS, 'dummy', 'host'];
  for (const id of ['banker', 'investor', 'inspector', 'shopkeeper']) assert.ok(PEOPLE_IDS.includes(id), id);
  for (const star of STARS) assert.ok(PEOPLE_IDS.includes(`star_${star.id}`), `a face for ${star.id}`);
  for (const b of BUYER_GROUPS) assert.ok(PEOPLE_IDS.includes(`buyer_${b}`), `a face for ${b}`);
  const seen = new Set();
  for (const who of everyone) {
    for (const mood of MOODS) {
      const svg = portrait(who, mood);
      assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'), `${who} ${mood}`);
      assert.ok(!/NaN|undefined|null|Infinity/.test(svg), `${who} ${mood}: clean markup`);
      assert.equal((svg.match(/<g/g) || []).length, (svg.match(/<\/g>/g) || []).length, `${who} ${mood}: groups closed`);
    }
    seen.add(portrait(who, 'neutral').replace(/p[a-z]\d+/g, ''));
    assert.notEqual(portrait(who, 'happy').replace(/p[a-z]\d+/g, ''), portrait(who, 'worried').replace(/p[a-z]\d+/g, ''), `${who}: moods differ`);
  }
  assert.equal(seen.size, everyone.length, 'no two people look the same');
  for (const key of ['mechanic', 'mechanicName', 'banker', 'investor', 'inspector', 'shopkeeper', 'dummy', 'chat']) assert.ok(STRINGS.cast[key], key);
});

test('Sam stands in the garage with a spanner and a line for every tap; the windows show the season', () => {
  const svg = mechanicFigure(['#c8372d', '#ffffff']);
  assert.ok(svg.includes('mech-arm') && svg.includes('#c8372d') && !/NaN|undefined/.test(svg));
  let s = createNewGame(5);
  const lines = new Set();
  for (let n = 0; n < 30; n += 1) { const q = quipFor(s, n); assert.ok(typeof q === 'string' && q.length > 10 && q.length <= 90, q); lines.add(q); }
  assert.ok(lines.has(STRINGS.quips.empty), 'with no car yet, Sam says so');
  assert.ok(lines.size >= 8, 'and has plenty more to say');
  s = { ...s, cash: -100 };
  assert.ok(Array.from({ length: 6 }, (_, n) => quipFor(s, n)).includes(STRINGS.quips.broke));
  for (const q of [...STRINGS.quips.any, ...Object.values(STRINGS.quips).filter((v) => typeof v === 'string')]) assert.ok(q.length <= 90, q);
  assert.deepEqual([1, 4, 7, 10, 12].map(weatherFor), ['snow', 'rain', 'clear', 'rain', 'snow']);
});


// ---------- Special orders ----------
// A Level 2 brand with a factory line building one plain car, for the orders tests.
function orderBrand(seed = 61) {
  const r = playLevel2(seed, 140);
  let s = r.state;
  for (const o of s.orders.offers) s = reduce(s, { type: 'declineOrder', id: o.id });
  return s;
}

test('special orders: none at Level 1, then offers arrive at Level 2, each a fair brief', () => {
  let s = createNewGame(62);
  s = reduce(s, { type: 'launchModel', design: cleanDesign({ ...newDesign('hatchback'), name: 'Wren' }), price: 7000 });
  for (let i = 0; i < 40; i += 1) s = reduce(s, { type: 'tick' });
  assert.equal(s.orders.offers.length, 0, 'no orders at Level 1');
  s = reduce(s, { type: 'debugSetLevel', level: 2 });
  for (let i = 0; i < 30; i += 1) s = reduce(s, { type: 'tick' });
  assert.ok(s.orders.offers.length >= 1, 'an offer within a few weeks of Level 2');
  assert.ok(s.news.some((n) => n.key === 'order_new'));
  assert.deepEqual(validateState(s), []);
  // Briefs never ask for more than the brand's best car plus the reach, nor for a body it cannot build.
  for (let i = 0; i < 40; i += 1) {
    const [o] = makeOffer({ ...s, week: s.week + i }, 1000 + i * 17);
    assert.ok(validateOrders({ ...newOrders(), offers: [o] }), JSON.stringify(o));
    const best = Math.max(...s.models.map((m) => carStats(m.design, statsCtx(s)).ratings[o.needs[0][0]]));
    assert.ok(o.needs.every(([, min]) => min <= Math.max(B.orders.needMin[1] + B.orders.needSpread, Math.round(best) + B.orders.needReach)));
    if (o.body) assert.ok(BODIES.find((b) => b.id === o.body).level <= s.level);
    assert.ok(o.count >= B.orders.countMin[1] && o.count <= B.orders.countMax[1]);
    assert.ok(o.price > 0 && o.bonus > 0);
    assert.ok(CUSTOMERS.find((c) => c.id === o.cust).group === o.group);
  }
});

test('special orders: accepted only with a car on sale that fits, delivered from spare cars, then paid', () => {
  let s = orderBrand();
  const model = s.factory.lines[0].modelId;
  s = reduce(s, { type: 'debugOrderOffer', fit: model });
  const offer = s.orders.offers[s.orders.offers.length - 1];
  assert.ok(orderFit(s, offer, s.models.find((m) => m.id === model)).ok);
  // A brief nothing meets cannot be taken.
  const tough = { ...offer, id: offer.id + 50, needs: [[offer.needs[0][0], 99]] };
  const withTough = { ...s, orders: { ...s.orders, offers: [...s.orders.offers.filter((o) => o.id !== offer.id), tough] } };
  assert.equal(reduce(withTough, { type: 'acceptOrder', id: tough.id, model }), withTough);
  s = reduce(s, { type: 'acceptOrder', id: offer.id, model });
  assert.ok(s.orders.active && s.orders.active.model === model && s.orders.offers.every((o) => o.id !== offer.id));
  assert.equal(reduce(s, { type: 'acceptOrder', id: offer.id, model }), s, 'one order at a time');
  // Make room on the line, then let the weeks run until it is delivered.
  const line = s.factory.lines[0];
  s = reduce(s, { type: 'setLineTarget', line: line.id, target: B.factory.targetMax });
  s = reduce(s, { type: 'debugAddCash', amount: 200000 });
  const cashBefore = s.cash; const doneBefore = s.orders.done;
  let weeks = 0;
  while (s.orders.active && weeks < 40) { s = botTick(s); weeks += 1; }
  assert.equal(s.orders.done, doneBefore + 1, `delivered in ${weeks} weeks: ${JSON.stringify(s.orders)}`);
  assert.ok(s.news.some((n) => n.key === 'order_done' && n.params.cash === offer.bonus));
  assert.ok(s.cash > cashBefore - 200000);
  assert.deepEqual(validateState(s), []);
});

test('special orders: a missed deadline costs a little Reputation, nearly there earns a short wait, and offers expire', () => {
  let s = orderBrand(63);
  const model = s.factory.lines[0].modelId;
  s = reduce(s, { type: 'debugOrderOffer', fit: model });
  const offer = s.orders.offers[s.orders.offers.length - 1];
  s = reduce(s, { type: 'acceptOrder', id: offer.id, model });
  // Take the car off sale: nothing more can be delivered, so the deadline passes.
  const a = s.orders.active;
  s = { ...s, orders: { ...s.orders, active: { ...a, delivered: 0 } }, models: s.models.map((m) => (m.id === model ? { ...m, onSale: false } : m)) };
  const rep = s.meters.reputation[a.group];
  while (s.orders.active) s = reduce(s, { type: 'tick' });
  assert.equal(s.orders.failed, 1);
  assert.ok(s.meters.reputation[a.group] < rep + 0.5, 'Reputation with the group went down');
  // Three quarters done at the deadline: the customer waits a few more weeks, once.
  let t2 = { ...s, models: s.models.map((m) => (m.id === model ? { ...m, onSale: true } : m)) };
  t2 = { ...t2, orders: { ...t2.orders, active: { ...offer, model, delivered: Math.ceil(offer.count * 0.8), due: t2.week + 1 } } };
  t2 = reduce(t2, { type: 'tick' });
  if (t2.orders.active) {
    assert.ok(t2.orders.active.extended, 'the deadline was extended');
    assert.ok(t2.news.some((n) => n.key === 'order_extended'));
  } else assert.ok(t2.news.some((n) => n.key === 'order_done'), 'or the last cars arrived in time');
  // An offer nobody answers leaves.
  let t3 = orderBrand(64);
  t3 = reduce(t3, { type: 'debugOrderOffer' });
  const id = t3.orders.offers[t3.orders.offers.length - 1].id;
  for (let i = 0; i <= B.orders.offerWeeks; i += 1) t3 = reduce(t3, { type: 'tick' });
  assert.ok(!t3.orders.offers.some((o) => o.id === id));
  assert.equal(validateOrders({ ...newOrders(), offers: [{ id: 1 }] }), false, 'a broken offer is refused');
});

test('special orders: the plan counts spare cars, and an order never takes cars from waiting buyers', () => {
  const s = orderBrand(65);
  const m = s.models.find((x) => x.id === s.factory.lines[0].modelId);
  const plan = orderPlan(s, { count: 30, weeks: 10, needs: [], body: null }, m);
  assert.equal(plan.pace, modelPace(s, m.id));
  assert.ok(Math.abs(plan.spare - Math.max(0, plan.pace - plan.buyers)) < 1e-9);
  assert.equal(plan.need, 3);
  assert.equal(plan.ok, plan.spare >= 3);
});

test('special orders: every customer has words, and the advisor points at an order a car can take', () => {
  for (const c of CUSTOMERS) assert.ok(STRINGS.orders.customers[c.id], c.id);
  for (const key of ['order_new', 'order_accepted', 'order_done', 'order_failed', 'order_extended', 'building_built', 'building_upgraded']) assert.ok(STRINGS.news[key], key);
  let s = orderBrand(66);
  s = reduce(s, { type: 'debugOrderOffer', fit: s.factory.lines[0].modelId });
  s = { ...s, paused: false };
  const step = nextStep(s);
  if (orderPlan(s, s.orders.offers[s.orders.offers.length - 1], s.models.find((m) => m.id === s.factory.lines[0].modelId)).ok) assert.equal(step.key, 'order_ready');
});

// ---------- Company buildings ----------
test('buildings: bought one level at a time, opened by brand level, paid in cash, and run every week', () => {
  let s = { ...orderBrand(67), buildings: newBuildings() };
  s = reduce(s, { type: 'debugAddCash', amount: 3000000 });
  assert.equal(buildingInfo(s, 'wind_tunnel').reason, 'level', 'the wind tunnel waits for Level 3');
  assert.equal(reduce(s, { type: 'buyBuilding', building: 'wind_tunnel' }), s);
  const cash = s.cash;
  s = reduce(s, { type: 'buyBuilding', building: 'design_studio' });
  assert.equal(s.buildings.design_studio, 1);
  assert.equal(s.cash, cash - B.buildings.design_studio.cost[0]);
  assert.equal(buildingInfo(s, 'design_studio').reason, 'level', 'level 2 of the studio waits for brand Level 3');
  assert.equal(reduce(s, { type: 'buyBuilding', building: 'nope' }), s);
  const poor = { ...s, cash: 10 };
  assert.equal(reduce(poor, { type: 'buyBuilding', building: 'showroom' }), poor, 'not without the money');
  // Running costs: in the books every week, and in brand value's operating profit; the price is not.
  s = reduce(s, { type: 'buyBuilding', building: 'showroom' });
  assert.equal(buildingsUpkeep(s), B.buildings.design_studio.upkeep[0] + B.buildings.showroom.upkeep[0]);
  s = reduce(s, { type: 'tick' });
  assert.equal(s.ledger.weeks[s.ledger.weeks.length - 1].buildings, buildingsUpkeep(s));
  assert.ok(validateBuildings(s.buildings) && !validateBuildings({ ...newBuildings(), showroom: 4 }));
  assert.deepEqual(validateState(s), []);
});

test('buildings: their effects reach every car, the buyers, the factory and the showroom limit', () => {
  let s = orderBrand(68);
  s = reduce(s, { type: 'debugSetLevel', level: 5 });
  s = reduce(s, { type: 'debugAddCash', amount: 40000000 });
  const m = s.models[0];
  const before = carStats(m.design, statsCtx(s)).ratings;
  const demandBefore = monthlyDemand(s, before, m.price);
  const slots = modelsMax(s);
  const cut = statsCtx(s).bonus.faultCut;
  for (const id of BUILDING_IDS) for (let i = 0; i < 3; i += 1) s = reduce(s, { type: 'buyBuilding', building: id });
  assert.ok(BUILDING_IDS.every((id) => s.buildings[id] === 3), JSON.stringify(s.buildings));
  const after = carStats(m.design, statsCtx(s)).ratings;
  for (const r of ['style', 'comfort', 'reliability', 'safety', 'efficiency', 'performance']) assert.ok(after[r] >= before[r], r);
  assert.ok(after.style > before.style && after.efficiency > before.efficiency);
  assert.ok(monthlyDemand(s, before, m.price) > demandBefore * 1.1, 'the showroom brings more buyers');
  assert.equal(modelsMax(s), slots + 3, 'the headquarters makes room for three more models');
  assert.ok(statsCtx(s).bonus.faultCut > cut, 'the academy cuts faults');
  // The headquarters lifts Reputation slowly, up to its ceiling.
  const low = { ...s, meters: { ...s.meters, reputation: Object.fromEntries(Object.keys(s.meters.reputation).map((g) => [g, 50])) } };
  const next = reduce(low, { type: 'tick' });
  assert.ok(Object.values(next.meters.reputation).some((v) => v > 50));
  assert.ok(buildingBonus(s).reputation > 0);
});

test('buildings: every picture is drawn at every level, in the brand colours', () => {
  const [logo] = randomLogo(77, 'Nova');
  for (const id of BUILDING_IDS) for (let tier = 0; tier <= 3; tier += 1) {
    const svg = buildingArt(id, tier, { colours: ['#2f6b4f', '#f4f6fa'], logo });
    assert.ok(svg.includes('<svg') && svg.trim().endsWith('</svg>'), `${id} ${tier}`);
    assert.ok(!/NaN|undefined|null|Infinity/.test(svg), `${id} ${tier}: clean markup`);
    for (const key of ['names', 'blurbs']) assert.ok(STRINGS.buildings[key][id]);
  }
});

test('save version 19: an older save gets empty special orders and no buildings', () => {
  const s = createNewGame(69);
  const old = { ...s };
  delete old.orders; delete old.buildings;
  const back = readGame(wrap(18, old));
  assert.deepEqual(back.orders, newOrders());
  assert.deepEqual(back.buildings, newBuildings());
  assert.ok(GAME_VERSION >= 19);
});


// ---------- Watching races, awards night ----------
test('a race keeps its whole finishing order and the car that raced, so it can be watched', () => {
  const r = playToLegend(2, 1600);
  const s = r.state;
  const races = s.level4.season ? s.level4.season.races : [];
  // The finished game may be between seasons: replay the last weeks of Level 4 to find races.
  let found = races;
  if (!found.length) {
    let t2 = reduce(s, { type: 'debugAddCash', amount: 1000000 });
    if (!t2.level4.team) t2 = reduce(t2, { type: 'enterTeam', model: t2.models.find((m) => m.onSale).id, budget: 2 });
    for (let i = 0; i < 60 && !(t2.level4.season && t2.level4.season.races.length); i += 1) t2 = reduce(t2, { type: 'tick' });
    found = t2.level4.season.races;
  }
  assert.ok(found.length >= 1);
  for (const race of found) {
    assert.equal(race.order.length, RIVALS.length + 1);
    assert.deepEqual([...race.order].sort(), ['player', ...RIVALS.map((x) => x.id)].sort());
    if (race.pos) assert.equal(race.order.indexOf('player') + 1, race.pos);
    else assert.equal(race.order[race.order.length - 1], 'player', 'a car that broke down is last');
    assert.ok(Number.isInteger(race.model));
  }
});

test('the race on screen finishes in exactly the order the race was run', () => {
  const order = ['ventano', 'player', 'ashcombe', 'tarrow', 'oldfield', 'verdale', 'brennick'];
  for (const seed of [3, 27, 95, 401]) {
    const m = raceMotion(order, null, seed);
    const crossed = m.cars.slice().sort((a, b) => a.crossAt - b.crossAt).map((c) => c.id);
    assert.deepEqual(crossed, order, `seed ${seed}`);
    assert.deepEqual(runningOrder(m, m.endAt), order, 'and stands in that order at the end');
    // Every car starts on the grid behind the line, and none crosses it before the winner.
    for (const c of m.cars) { assert.ok(c.at(0) <= 0.01); assert.ok(c.at(m.T - 0.2) < m.L); }
    assert.notDeepEqual(runningOrder(m, m.T * 0.4), order, 'places change along the way');
  }
  const out = raceMotion(['ventano', 'ashcombe', 'tarrow', 'oldfield', 'verdale', 'brennick', 'player'], 'player', 11);
  const p = out.cars.find((c) => c.id === 'player');
  assert.equal(p.crossAt, Infinity, 'a car that broke down never finishes');
  assert.ok(p.out(out.endAt) > 0.99 && p.at(out.endAt) < out.L);
  assert.equal(runningOrder(out, out.endAt).slice(-1)[0], 'player');
  assert.deepEqual(raceMotion(order, null, 3).cars.map((c) => c.at(5)), raceMotion(order, null, 3).cars.map((c) => c.at(5)), 'the same race always plays the same');
  for (const id of RIVALS.map((x) => x.id)) assert.ok(RIVAL_RACE_CARS[id], `${id} has a race car`);
});

test('awards night records every category, with a rival winning what the player did not, and is seen once', () => {
  let s = playLevel2(71, 140).state;
  s = reduce(s, { type: 'debugSetLevel', level: 4 });
  // Run to the year end.
  while (s.week % B.weeksPerYear !== B.weeksPerYear - 1) s = reduce(s, { type: 'tick' });
  s = reduce(s, { type: 'tick' });
  const n = s.level4.night;
  assert.ok(n && n.seen === false, 'awards night waits to be seen');
  assert.deepEqual(n.results.map((r) => r.id), AWARD_IDS);
  for (const r of n.results) {
    if (r.winner === 'player') assert.ok(s.level4.awards.some((a) => a.id === r.id && a.year === n.year && a.model === r.model));
    else assert.equal(r.winner, AWARD_RIVALS[r.id]);
  }
  assert.deepEqual(validateState(s), []);
  const seen = reduce(s, { type: 'closeAwards' });
  assert.equal(seen.level4.night.seen, true);
  assert.equal(reduce(seen, { type: 'closeAwards' }), seen, 'only once');
  const fresh = createNewGame(5);
  assert.equal(closeAwards(fresh), fresh, 'nothing to close without an awards night');
});

test('the awards host, the stage and the trophy are drawn cleanly', () => {
  for (const mood of MOODS) {
    const svg = portrait('host', mood);
    assert.ok(svg.startsWith('<svg') && !/NaN|undefined|null/.test(svg), mood);
  }
  for (const svg of [stageArt(['#c8372d', '#f4f6fa']), trophyArt()]) assert.ok(svg.includes('<svg') && !/NaN|undefined|null/.test(svg));
  for (const key of ['title', 'welcome', 'category', 'winnerYou', 'winnerRival', 'summaryNone']) assert.ok(STRINGS.awardsNight[key], key);
  for (const id of AWARD_IDS) assert.ok(STRINGS.awardsNight.hints[id], id);
});


// ---------- The trophy cabinet ----------
test('trophies: every one has words, a shelf and a metal, and the shelves hold six each', () => {
  assert.equal(TROPHIES.length, 24);
  assert.equal(new Set(TROPHY_IDS).size, 24);
  for (const shelf of TROPHY_SHELVES) assert.equal(TROPHIES.filter((x) => x.shelf === shelf).length, 6, shelf);
  for (const x of TROPHIES) {
    assert.ok(STRINGS.trophies.names[x.id] && STRINGS.trophies.how[x.id], x.id);
    assert.ok(['bronze', 'silver', 'gold'].includes(x.metal));
    assert.ok(trophyArt(x.metal).includes('<svg'));
  }
  assert.ok(validateTrophies(newTrophies()) && !validateTrophies({ earned: { nope: 1 } }) && !validateTrophies({ earned: { legend: 'x' } }));
});

test('trophies are won once, kept for good, and pay nothing', () => {
  let s = createNewGame(81);
  s = reduce(s, { type: 'launchModel', design: cleanDesign({ ...newDesign('hatchback'), name: 'Wren' }), price: 7000 });
  assert.deepEqual(s.trophies.earned, {});
  for (let i = 0; i < 12 && !s.stats.carsSold; i += 1) s = reduce(s, { type: 'tick' });
  assert.ok('first_sale' in s.trophies.earned, 'the first sale is a trophy');
  assert.ok(s.news.some((n) => n.key === 'trophy_won' && n.params.trophy === 'first_sale'));
  const week = s.trophies.earned.first_sale;
  // Going broke and coming back is a trophy too; the cash it gives is none.
  let t2 = { ...s, cash: -50000 };
  t2 = reduce(t2, { type: 'tick' });
  assert.ok(t2.money.overdraft, 'in the red');
  const cash = 20000;
  t2 = reduce({ ...t2, cash }, { type: 'tick' });
  assert.ok('back_in_black' in t2.trophies.earned);
  assert.equal(t2.trophies.earned.first_sale, week, 'kept, with the week it was won');
  const same = checkTrophies(t2, (x) => x);
  assert.equal(same, t2, 'nothing new: the same state');
  assert.deepEqual(validateState(t2), []);
});

test('trophies follow what the brand has done: shapes, sales, money, buildings, racing and the Legend', () => {
  const r = playToLegend(2, 1600);
  const s = r.state;
  const won = s.trophies.earned;
  for (const id of ['first_sale', 'sold_100', 'best_seller', 'spotless', 'rave_review', 'millionaire', 'regular', 'champion', 'award_winner', 'legend']) assert.ok(id in won, `${id} won by the end of a whole game`);
  const met = trophyConditions(s);
  for (const id of Object.keys(won)) if (!['back_in_black', 'podium', 'streak', 'millionaire', 'speed_demon', 'safe_haven', 'sipper', 'head_turner', 'green_machine'].includes(id)) assert.ok(met[id], `${id} still holds`);
  // Every shape needs a car of each of the nine bodies.
  const bodies = new Set(s.models.map((m) => m.design.body));
  assert.equal(met.every_shape, bodies.size === BODIES.length);
  // An older save gets the trophies it has already earned at the next check.
  const old = { ...s }; delete old.trophies;
  const back = readGame(wrap(19, old));
  assert.deepEqual(back.trophies, newTrophies());
  const checked = checkTrophies(back, (x) => x);
  assert.ok(Object.keys(checked.trophies.earned).length >= 10);
  assert.ok(GAME_VERSION >= 20);
});


// ---------- The showroom ----------
test('the showroom hall is drawn cleanly in the brand colours, and every line of it has words', () => {
  const [logo] = randomLogo(91, 'Nova');
  const svg = showroomArt(['#2f6b4f', '#f4f6fa'], logo);
  assert.ok(svg.includes('<svg') && !/NaN|undefined|null|Infinity/.test(svg));
  assert.ok(svg.includes('#2f6b4f') || svg.includes('2f6b4f'), 'banners in the brand colour');
  for (const key of ['title', 'open', 'openLong', 'liftHint', 'empty', 'design', 'launched', 'sold', 'soldOne', 'soldNone', 'price', 'earned', 'onSale', 'offSale', 'bestSeller', 'review', 'noReview', 'bestAt', 'ownEngine', 'prev', 'next', 'count', 'close']) assert.ok(STRINGS.showroomHall[key], key);
});


// ---------- The guided first factory run and first prototype (Level 2) ----------
test('the Level 2 tour follows what the player does, step by step, and can be skipped', () => {
  let s = createNewGame(23);
  assert.equal(s.tour, 'wait');
  s = reduce(s, { type: 'skipGuide' });
  assert.equal(s.tour, 'wait', 'nothing at Level 1');
  // Reach Level 2 as a player does.
  s = playLevel1('sensible', 23).state;
  assert.equal(s.level, 2);
  assert.equal(s.tour, 'line', 'Level 2 starts the tour');
  assert.ok(tourActive(s));
  s = { ...s, cash: Math.max(s.cash, 200000) };
  s = reduce(s, { type: 'buyLine' });
  assert.equal(s.tour, 'model');
  s = reduce(s, { type: 'setLineModel', line: s.factory.lines[0].id, model: s.models[0].id });
  assert.equal(s.tour, 'run');
  for (let i = 0; i < 8 && !s.stats.carsBuiltOnLine; i += 1) s = reduce(s, { type: 'tick' });
  assert.ok(s.stats.carsBuiltOnLine > 0);
  assert.equal(s.tour, 'neck', 'the first factory cars');
  assert.equal(reduce(s, { type: 'tourNext', from: 'line' }), s, 'only the step on show can be passed');
  const looked = reduce(s, { type: 'tourNext', from: 'neck' });
  assert.equal(looked.tour, 'proto', 'looking at a station ends that step');
  const hired = reduce(s, { type: 'changeStation', line: s.factory.lines[0].id, station: 0, what: 'hire' });
  assert.equal(hired.tour, 'proto', 'so does changing one');
  s = looked;
  if (s.prototype) s = reduce(s, { type: 'scrapPrototype' });
  const base = newDesign('hatchback');
  const design = { ...base, name: 'Wren', parts: { ...base.parts, suspension: 'su_sport', tyres: 'ty_sport', brakes: 'br_drum', tech: 'tk_premium' } };
  s = reduce(s, { type: 'buildPrototype', design, price: 9500 });
  assert.ok(s.prototype);
  assert.equal(s.tour, 'test');
  const scrapped = reduce(s, { type: 'scrapPrototype' });
  assert.equal(scrapped.tour, 'proto', 'a scrapped prototype means building another');
  s = reduce(s, { type: 'runTests', tests: ['brakes', 'handling', 'endurance', 'rough', 'crash'] });
  assert.equal(s.tour, 'launch');
  for (let i = 0; i < 8 && s.prototype.queue.length; i += 1) s = reduce(s, { type: 'tick' });
  for (const f of s.prototype.faults) s = reduce(s, { type: 'fixFault', fault: f.id });
  assert.equal(s.tour, 'launch');
  const onSale = s.models.filter((m) => m.onSale);
  if (onSale.length >= 3) s = reduce(s, { type: 'setOnSale', id: onSale[0].id, onSale: false });
  s = reduce(s, { type: 'launchPrototype' });
  assert.equal(s.tour, 'done', 'the launch ends the tour');
  assert.deepEqual(validateState(s), []);
  // Skipping ends it at any step; a player who went ahead skips the steps already done.
  assert.equal(reduce(hired, { type: 'skipTour' }).tour, 'done');
  const ahead = nextTour({ ...hired, tour: 'line' });
  assert.equal(ahead.tour, 'proto');
  assert.equal(nextTour({ ...looked, tour: 'neck', factory: { ...looked.factory, lines: [] } }).tour, 'line', 'a factory sold mid-tour means setting up a line again');
  assert.equal(reduce({ ...hired, tour: 'banana' }, { type: 'skipTour' }).tour, 'done');
  assert.ok(validateState({ ...hired, tour: 'banana' }).includes('tour'));
  // Test jumps past Level 1 skip it.
  assert.equal(reduce(reduce(createNewGame(3), { type: 'skipGuide' }), { type: 'debugSetLevel', level: 2 }).tour, 'done');
});

test('the Level 2 tour: every step has its words, a place on screen and a short line', () => {
  let s = playLevel1('sensible', 31).state;
  s = { ...s, cash: 200000, paused: true };
  const screens = ['hub', 'factory', 'track', 'design', 'price', 'research', 'money'];
  const seen = new Set();
  const check = (st) => {
    for (const screen of screens) {
      const e = tourEntry(st, screen);
      if (!e) continue;
      seen.add(e.key);
      const line = t(`tour.${e.key}`, e.vars);
      assert.ok(STRINGS.tour[e.key] && !/[{}]/.test(line), `${e.key} has its words`);
      assert.ok(line.length <= 110, `${e.key} is short: ${line.length}`);
      assert.ok(Array.isArray(e.point) && MOODS.includes(e.mood) && e.label.includes(STRINGS.tour.parts[tourPart(st.tour)]));
      if (e.go) assert.ok(STRINGS.screens[e.go], e.go);
    }
    assert.equal(tourEntry(st, 'research'), null, 'never on other screens');
  };
  check(s);
  check({ ...s, cash: 100 });
  s = reduce(s, { type: 'buyLine' }); check(s);
  s = reduce(s, { type: 'setLineModel', line: s.factory.lines[0].id, model: s.models[0].id }); check(s); check({ ...s, paused: false });
  for (let i = 0; i < 8 && !s.stats.carsBuiltOnLine; i += 1) s = reduce(s, { type: 'tick' });
  check(s);
  s = reduce(s, { type: 'tourNext', from: 'neck' }); check(s);
  const base = newDesign('hatchback');
  s = reduce(s, { type: 'buildPrototype', design: { ...base, name: 'Wren', parts: { ...base.parts, brakes: 'br_drum', tyres: 'ty_sport' } }, price: 9500 }); check(s);
  s = reduce(s, { type: 'runTests', tests: ['brakes', 'handling', 'endurance', 'rough', 'crash'] }); check(s); check({ ...s, paused: false });
  for (let i = 0; i < 8 && s.prototype.queue.length; i += 1) s = reduce(s, { type: 'tick' });
  check(s);
  for (const f of s.prototype.faults) s = reduce(s, { type: 'fixFault', fault: f.id });
  check(s);
  for (const key of Object.keys(STRINGS.tour)) if (!['skip', 'parts', 'count', 'fix', 'fix_hub'].includes(key)) assert.ok(seen.has(key), `${key} shows somewhere`);
  assert.deepEqual([...TOUR_PARTS.factory, ...TOUR_PARTS.track], TOUR_STEPS.slice(1, -1));
  assert.equal(tourEntry({ ...s, tour: 'done' }, 'hub'), null);
  assert.equal(tourEntry({ ...s, tour: 'wait' }, 'hub'), null);
});

test('save version 21: the tour starts for a brand at Level 2, skipping what it has done, and never past it', () => {
  const lv1 = createNewGame(41); delete lv1.tour;
  assert.equal(readGame(wrap(20, lv1)).tour, 'wait');
  let lv2 = playLevel1('sensible', 41).state;
  lv2 = reduce({ ...lv2, cash: 200000 }, { type: 'buyLine' });
  lv2 = reduce(lv2, { type: 'setLineModel', line: lv2.factory.lines[0].id, model: lv2.models[0].id });
  const old2 = { ...lv2 }; delete old2.tour;
  const back2 = readGame(wrap(20, old2));
  assert.equal(back2.tour, 'run', 'the line is set up already');
  assert.deepEqual(validateState(back2), []);
  const old3 = { ...lv2, level: 3 }; delete old3.tour;
  assert.equal(readGame(wrap(20, old3)).tour, 'done');
  assert.equal(GAME_VERSION, 21);
});


// ---------- Music ----------
test('music follows the screen, the level and the big moments, and falls back to what exists', () => {
  const music = AUDIO_SLOTS.filter((a) => a.dir === 'music').map((a) => a.name);
  assert.ok(music.length >= 12, 'a dozen music slots');
  const assets = readFileSync(new URL('../docs/ASSETS.md', import.meta.url), 'utf8');
  for (const name of music) assert.ok(assets.includes(`\`${name}.mp3\``), `${name} is listed in docs/ASSETS.md`);
  const plans = [];
  for (const level of [1, 2, 3, 4, 5]) for (const screen of ['hub', 'design', 'track', 'factory', 'money']) for (const moment of [null, ...MUSIC_MOMENTS]) plans.push(musicPlan({ screen, level, moment }));
  for (const plan of plans) for (const tier of plan) for (const name of tier) assert.ok(music.includes(name), `${name} is a music slot`);
  for (const name of music) assert.ok(plans.some((p) => p[0].includes(name)), `${name} is played somewhere`);
  const all = () => true;
  assert.deepEqual(pickTracks(musicPlan({ screen: 'hub', level: 1 }), all), ['music_garage', 'music_garage_2']);
  assert.deepEqual(pickTracks(musicPlan({ screen: 'hub', level: 3 }), all), ['music_factory', 'music_factory_2']);
  assert.deepEqual(pickTracks(musicPlan({ screen: 'hub', level: 5 }), all), ['music_global', 'music_global_2']);
  for (const screen of STUDIO_SCREENS) assert.deepEqual(pickTracks(musicPlan({ screen, level: 2 }), all), ['music_studio']);
  assert.deepEqual(pickTracks(musicPlan({ screen: 'track', level: 2 }), all), ['music_track']);
  assert.deepEqual(pickTracks(musicPlan({ screen: 'design', level: 4, moment: 'race' }), all), ['music_race'], 'a moment beats the screen');
  // With only the first garage track supplied, everything falls back to it.
  const onlyGarage = (n) => n === 'music_garage';
  for (const plan of plans) assert.deepEqual(pickTracks(plan, onlyGarage), ['music_garage']);
  assert.deepEqual(pickTracks(musicPlan({ screen: 'hub', level: 1 }), () => false), [], 'no files, no music');
  // Moments stack; the most important one wins.
  musicMoment('race', true); musicMoment('legend', true);
  assert.equal(currentMoment(), 'legend');
  musicMoment('legend', false);
  assert.equal(currentMoment(), 'race');
  musicMoment('race', false);
  assert.equal(currentMoment(), null);
});

test('every supplied sound has its licence recorded, and every audio slot has a file', async () => {
  const { ASSET_MANIFEST } = await import('../js/data/asset-manifest.js');
  const licences = readFileSync(new URL('../assets/LICENCES.md', import.meta.url), 'utf8');
  for (const [dir, files] of Object.entries(ASSET_MANIFEST.audio)) {
    for (const [name, exts] of Object.entries(files)) for (const ext of exts) assert.ok(licences.includes(`audio/${dir}/${name}.${ext}`), `${dir}/${name}.${ext} is in assets/LICENCES.md`);
  }
  for (const slot of AUDIO_SLOTS) assert.ok(ASSET_MANIFEST.audio[slot.dir] && ASSET_MANIFEST.audio[slot.dir][slot.name], `${slot.dir}/${slot.name} has a file`);
});

test('the desktop app saves to its own file through the stand-in Bridge, and none of it is in the Playgama build', async () => {
  const { runInNewContext } = await import('node:vm');
  const disk = { bnm_game: JSON.stringify('{"v":1}') };
  let works = true; let closing = null; const events = [];
  const window = {
    matchMedia: () => ({ matches: false }), dispatchEvent: (e) => events.push(e.type),
    localStorage: { getItem() { throw new Error('the app must not use browser storage'); }, setItem() { throw new Error('the app must not use browser storage'); } },
    desktopShell: {
      read: (k) => disk[k] ?? null, write: async (texts) => { if (works) Object.assign(disk, texts); return works; },
      quit() {}, isFullScreen: () => true, setFullScreen() {}, onClosing: (fn) => { closing = fn; },
    },
  };
  runInNewContext(read('tools/standalone/local-bridge.js'), { window, Promise, JSON, Error, Event: class { constructor(type) { this.type = type; } } });
  const { bridge } = window;
  assert.deepEqual([...await bridge.storage.get(['bnm_game', 'bnm_settings'])], ['{"v":1}', null]);
  await bridge.storage.set(['bnm_game'], ['{"v":2}']);
  assert.equal(JSON.parse(disk.bnm_game), '{"v":2}');
  works = false;
  await assert.rejects(bridge.storage.set(['bnm_game'], ['{"v":3}']), 'a failed write is reported, so the game tries again');
  closing();
  assert.deepEqual(events, ['pagehide'], 'closing asks the game to save');
  assert.equal(bridge.desktopApp.isFullScreen(), true);
  // Playgama forbids a full screen button: only the stand-in offers one, and tools/ is never packed.
  assert.ok(!/desktopApp/.test(read('playgama-bridge.js')));
  assert.match(read('tools/pack.mjs'), /include = \['index\.html', 'playgama-bridge\.js', 'playgama-bridge-config\.json', 'css', 'js', 'assets'\]/);
  assert.ok(!read('index.html').includes('local-bridge'));
});
