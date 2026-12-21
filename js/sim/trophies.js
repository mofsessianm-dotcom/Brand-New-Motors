// The trophy cabinet: 24 collectable trophies, each earned once and kept for good. They pay nothing, so
// they never change how fast the brand grows. Checked every week and after a launch or a purchase, from
// what the state shows (an older save gets the trophies it already deserves when it is next checked). Pure.
import { BALANCE as B } from '../data/balance.js';
import { TROPHIES, TROPHY_IDS } from '../data/trophies.js';
import { BODIES } from '../data/bodies.js';
import { BUILDING_IDS } from '../data/buildings.js';
import { carStats } from './car.js';
import { statsCtx } from './research.js';

const T = B.trophies;
const AWARD_COUNT = 4;

export const newTrophies = () => ({ earned: {} });

export function validateTrophies(x) {
  return !!x && !!x.earned && typeof x.earned === 'object' && Object.entries(x.earned).every(([id, week]) => TROPHY_IDS.includes(id) && Number.isInteger(week));
}

// Whether each trophy's condition holds now: { id: true | false }.
export function trophyConditions(state) {
  const s = state;
  const onSale = s.models.filter((m) => m.onSale);
  const ctx = statsCtx(s);
  const ratings = onSale.map((m) => carStats(m.design, ctx).ratings);
  const best = (r) => ratings.reduce((n, x) => Math.max(n, x[r]), 0);
  const bodies = new Set(s.models.map((m) => m.design.body));
  const l4 = s.level4 || {};
  const awards = l4.awards || [];
  const awardYears = {};
  for (const a of awards) (awardYears[a.year] || (awardYears[a.year] = new Set())).add(a.id);
  return {
    first_sale: s.stats.carsSold >= 1,
    sold_100: s.stats.carsSold >= T.sold100,
    full_garage: !!(s.garage.tools && s.garage.helper),
    five_shapes: bodies.size >= T.shapes,
    best_seller: s.models.some((m) => m.sold >= T.bestSeller),
    spotless: s.models.some((m) => m.review && m.review.clean),
    speed_demon: best('performance') >= T.speed,
    safe_haven: best('safety') >= T.safety,
    sipper: best('efficiency') >= T.efficiency,
    head_turner: best('style') >= T.style,
    green_machine: onSale.some((m) => m.design.ownEngine && m.design.ownEngine.kind === 'electric' && m.design.parts.powertrain === 'own'),
    rave_review: s.models.some((m) => m.review && m.review.score >= T.review),
    millionaire: s.cash >= T.cash,
    back_in_black: !!(s.money && s.money.lastStart !== null && !s.money.overdraft && s.cash >= 0),
    regular: !!(s.orders && s.orders.done >= T.orders),
    builder: !!(s.buildings && BUILDING_IDS.every((id) => s.buildings[id] > 0)),
    streak: !!(s.targets && s.targets.streak >= T.streak),
    every_shape: BODIES.every((b) => bodies.has(b.id)),
    podium: (l4.titles || 0) > 0 || !!(l4.season && l4.season.races.some((r) => r.pos >= 1 && r.pos <= 3)),
    champion: (l4.titles || 0) > 0,
    award_winner: awards.length > 0,
    clean_sweep: Object.values(awardYears).some((set) => set.size >= AWARD_COUNT),
    sold_10000: s.stats.carsSold >= T.sold10000,
    legend: !!(s.legend && s.legend.week !== null),
  };
}

// Adds every trophy newly earned, with a news line for each. Returns the same state when nothing changed.
export function checkTrophies(state, addNews) {
  if (!state.trophies) return state;
  const met = trophyConditions(state);
  const fresh = TROPHIES.filter((x) => met[x.id] && !(x.id in state.trophies.earned));
  if (!fresh.length) return state;
  let s = { ...state, trophies: { ...state.trophies, earned: { ...state.trophies.earned, ...Object.fromEntries(fresh.map((x) => [x.id, state.week])) } } };
  for (const x of fresh) s = addNews(s, 'good', 'trophy_won', { trophy: x.id });
  return s;
}

export const trophyCount = (state) => (state.trophies ? Object.keys(state.trophies.earned).length : 0);
