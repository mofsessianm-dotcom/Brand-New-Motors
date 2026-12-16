// The game state: how a new game starts and what a valid state looks like. Pure, no DOM.
import { BALANCE as B } from '../data/balance.js';
import { PALETTE, paletteHex, contrast } from '../data/palette.js';
import { BRAND_NAMES, BADGE_SHAPES, BADGE_EMBLEMS, NAME_MAX, SLOGAN_MAX } from '../data/names.js';
import { STAT_KEYS, FLAG_KEYS } from '../data/goals.js';
import { nextInt, pick, seedFrom } from './rng.js';

export const GAME_VERSION = 1;

export function createNewGame(seedValue) {
  const seed = seedFrom(seedValue);
  let rng = seed;
  let name; let shape; let emblem; let first; let second;
  [name, rng] = pick(rng, BRAND_NAMES);
  [shape, rng] = pick(rng, BADGE_SHAPES);
  [emblem, rng] = pick(rng, BADGE_EMBLEMS);
  [first, rng] = pick(rng, PALETTE);
  const partners = PALETTE.filter((c) => contrast(c.hex, first.hex) >= B.minContrastBadge);
  [second, rng] = pick(rng, partners.length ? partners : PALETTE);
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
    brand: { name, badge: { shape, emblem }, colours: [first.id, second.id], slogan: '', focus: [] },
    stats: Object.fromEntries(STAT_KEYS.map((k) => [k, 0])),
    flags: Object.fromEntries(FLAG_KEYS.map((k) => [k, false])),
    goalsDone: {},
    news: [{ id: 1, week: 0, kind: 'info', key: 'welcome', params: { brand: name } }],
    newsSeq: 1,
    nextFlavourWeek: B.flavourGapMin + gap,
    history: [],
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
    if (!b.badge || !BADGE_SHAPES.includes(b.badge.shape) || !BADGE_EMBLEMS.includes(b.badge.emblem)) p.push('brand.badge');
    if (!Array.isArray(b.colours) || b.colours.length !== 2
      || !b.colours.every((id) => PALETTE.some((c) => c.id === id))) p.push('brand.colours');
    if (typeof b.slogan !== 'string' || b.slogan.length > SLOGAN_MAX) p.push('brand.slogan');
    if (!Array.isArray(b.focus) || b.focus.length > 2) p.push('brand.focus');
  }
  if (!s.stats || !STAT_KEYS.every((k) => isNum(s.stats[k]))) p.push('stats');
  if (!s.flags || !FLAG_KEYS.every((k) => typeof s.flags[k] === 'boolean')) p.push('flags');
  if (!s.goalsDone || typeof s.goalsDone !== 'object') p.push('goalsDone');
  if (!Array.isArray(s.news) || s.news.length > B.newsMax
    || !s.news.every((n) => isInt(n.id) && isInt(n.week) && typeof n.key === 'string')) p.push('news');
  if (!isInt(s.newsSeq)) p.push('newsSeq');
  if (!isInt(s.nextFlavourWeek)) p.push('nextFlavourWeek');
  if (!Array.isArray(s.history) || s.history.length > B.historyMaxYears) p.push('history');
  return p;
}

export function brandHexes(state) {
  return state.brand.colours.map(paletteHex);
}
