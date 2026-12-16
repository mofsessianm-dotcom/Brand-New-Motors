// The game state: how a new game starts and what a valid state looks like. Pure, no DOM.
import { BALANCE as B } from '../data/balance.js';
import { PALETTE, paletteHex } from '../data/palette.js';
import { BRAND_NAMES, NAME_MAX, SLOGAN_MAX } from '../data/names.js';
import { FOCUS_IDS } from '../data/focus.js';
import { STAT_KEYS, FLAG_KEYS } from '../data/goals.js';
import { nextInt, pick, seedFrom } from './rng.js';
import { randomLogo, validateLogo } from './logo.js';
import { newMeters, validateMeters } from './meters.js';
import { validateDesign } from './car.js';

export const GAME_VERSION = 3;

export function createNewGame(seedValue) {
  const seed = seedFrom(seedValue);
  let rng = seed;
  let name; let logo; let colours;
  [name, rng] = pick(rng, BRAND_NAMES);
  [logo, colours, rng] = randomLogo(rng, name);
  let gap;
  [gap, rng] = nextInt(rng, B.flavourGapMax - B.flavourGapMin + 1);

  return {
    seed,
    rng,
    week: 0,
    level: 1,
    cash: B.startCash,
    speed: 1,
    paused: false,
    brand: { name, slogan: '', logo, colours, focus: [], foundedWeek: 0, lastFocusSwapWeek: null },
    meters: newMeters(),
    stats: Object.fromEntries(STAT_KEYS.map((k) => [k, 0])),
    flags: Object.fromEntries(FLAG_KEYS.map((k) => [k, false])),
    goalsDone: {},
    news: [{ id: 1, week: 0, kind: 'info', key: 'welcome', params: { brand: name } }],
    newsSeq: 1,
    nextFlavourWeek: B.flavourGapMin + gap,
    history: [],
    designs: [],
    designSeq: 0,
    draft: null,
  };
}

export function dateOf(week) {
  return {
    year: Math.floor(week / B.weeksPerYear) + 1,
    month: Math.floor((week % B.weeksPerYear) / B.weeksPerMonth) + 1,
    week: (week % B.weeksPerMonth) + 1,
  };
}

// Returns a list of problems. An empty list means the state is valid.
export function validateState(s) {
  const p = [];
  const isInt = (v) => Number.isInteger(v);
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  if (!s || typeof s !== 'object') return ['state is not an object'];
  if (!isInt(s.seed)) p.push('seed');
  if (!isInt(s.rng)) p.push('rng');
  if (!isInt(s.week) || s.week < 0) p.push('week');
  if (!isInt(s.level) || s.level < 1 || s.level > B.maxLevel) p.push('level');
  if (!isNum(s.cash)) p.push('cash');
  if (!B.speeds.includes(s.speed)) p.push('speed');
  if (typeof s.paused !== 'boolean') p.push('paused');
  const b = s.brand;
  if (!b || typeof b.name !== 'string' || !b.name.length || b.name.length > NAME_MAX) p.push('brand.name');
  else {
    if (validateLogo(b.logo).length) p.push('brand.logo');
    if (!Array.isArray(b.colours) || b.colours.length !== 2 || b.colours[0] === b.colours[1]
      || !b.colours.every((id) => PALETTE.some((c) => c.id === id))) p.push('brand.colours');
    if (typeof b.slogan !== 'string' || b.slogan.length > SLOGAN_MAX) p.push('brand.slogan');
    if (!Array.isArray(b.focus) || ![0, 2].includes(b.focus.length) || !b.focus.every((f) => FOCUS_IDS.includes(f))
      || (b.focus.length === 2 && b.focus[0] === b.focus[1])) p.push('brand.focus');
    if (!isInt(b.foundedWeek)) p.push('brand.foundedWeek');
    if (b.lastFocusSwapWeek !== null && !isInt(b.lastFocusSwapWeek)) p.push('brand.lastFocusSwapWeek');
  }
  if (!s.stats || !STAT_KEYS.every((k) => isNum(s.stats[k]))) p.push('stats');
  if (!s.flags || !FLAG_KEYS.every((k) => typeof s.flags[k] === 'boolean')) p.push('flags');
  if (!validateMeters(s.meters)) p.push('meters');
  if (!s.goalsDone || typeof s.goalsDone !== 'object') p.push('goalsDone');
  if (!Array.isArray(s.news) || s.news.length > B.newsMax
    || !s.news.every((n) => isInt(n.id) && isInt(n.week) && typeof n.key === 'string')) p.push('news');
  if (!isInt(s.newsSeq)) p.push('newsSeq');
  if (!isInt(s.nextFlavourWeek)) p.push('nextFlavourWeek');
  if (!Array.isArray(s.history) || s.history.length > B.historyMaxYears) p.push('history');
  if (!Array.isArray(s.designs) || s.designs.length > B.designsMax
    || !s.designs.every((d) => isInt(d.id) && d.name && validateDesign(d).length === 0)
    || new Set(s.designs.map((d) => d.id)).size !== s.designs.length) p.push('designs');
  if (!isInt(s.designSeq)) p.push('designSeq');
  if (s.draft !== null && validateDesign(s.draft).length) p.push('draft');
  return p;
}

export function brandHexes(state) {
  return state.brand.colours.map(paletteHex);
}
