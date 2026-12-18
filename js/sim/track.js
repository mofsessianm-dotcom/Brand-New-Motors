// The Test Track: a prototype of a new design, the faults it hides, the tests that find them,
// the launch, and the magazine review that follows. Pure: no DOM.
import { BALANCE as B } from '../data/balance.js';
import { TESTS, FAULTS, faultById } from '../data/faults.js';
import { BUYERS } from '../data/buyers.js';
import { RATINGS } from '../data/parts.js';
import { NAME_MAX } from '../data/names.js';
import { carStats, cleanDesign, validateDesign, freeDesignName } from './car.js';
import { checkText } from './text-filter.js';
import { verdict } from './market.js';
import { brokenClaims } from './marketing.js';
import { testWeeksOff, reviewBonus } from './staff.js';
import { next, nextInt } from './rng.js';
import { statsCtx } from './research.js';

const T = B.track;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const round1 = (v) => Math.round(v * 10) / 10;

// A fault on a prototype is hidden (0), found (1) or fixed (2).
export const HIDDEN = 0; export const FOUND = 1; export const FIXED = 2;

export const trackOpen = (state) => state.level >= T.unlockLevel;

export function prototypeCost(design, level) {
  return Math.round((T.prototypeBase + carStats(design, level).numbers.cost * T.prototypeShare) / 50) * 50;
}

/**
 * What the engineers expect before any test is run.
 * Returns { expected, band: 'low'|'medium'|'high', reasons: [ids] }.
 * Reasons: 'reliability' (low Reliability), 'hints' (orange hints in the designer), 'own_engine', 'solid' (high Reliability helps).
 */
export function riskInfo(design, level) {
  const st = carStats(design, level);
  const reasons = [];
  let expected = T.faultsBase;
  const gap = T.faultsReliabilityFrom - st.ratings.reliability;
  if (gap > 0) { expected += gap * T.faultsPerReliability; reasons.push('reliability'); }
  else if (gap < -4) { expected = Math.max(0.5, expected + gap / 25); reasons.push('solid'); }
  const hints = st.warnings.filter((w) => !w.severe).length;
  if (hints) { expected += hints * T.faultsPerWarning; reasons.push('hints'); }
  if (st.ownEngine) { expected += T.faultsOwnEngine; reasons.push('own_engine'); }
  expected = Math.min(T.faultsMax, expected);
  const band = expected < T.riskBands[0] ? 'low' : expected < T.riskBands[1] ? 'medium' : 'high';
  return { expected, band, reasons, stats: st };
}

// Picks the faults a design hides. Weak areas of the car are more likely to hide one.
function rollFaults(design, level, rngIn) {
  const { expected, stats } = riskInfo(design, level);
  let rng = rngIn; let roll;
  [roll, rng] = next(rng);
  const count = Math.min(T.faultsMax, Math.floor(expected) + (roll < expected - Math.floor(expected) ? 1 : 0));
  const r = stats.ratings;
  const hint = (id) => stats.warnings.some((w) => w.id === id);
  const weight = {
    brakes: 1 + Math.max(0, 50 - r.safety) / 20 + (hint('brakes_weak') ? 2 : 0),
    handling: 1 + Math.max(0, 50 - r.handling) / 20 + (hint('suspension_load') || hint('tyres_weak') ? 1.5 : 0),
    endurance: 1.3 + Math.max(0, 58 - r.reliability) / 12 + (stats.ownEngine ? 0.8 : 0) + (hint('gearbox_torque') ? 2 : 0),
    rough: 1 + Math.max(0, 50 - r.comfort) / 25,
    crash: 0.8 + Math.max(0, 48 - r.safety) / 15,
  };
  const pool = [...FAULTS];
  const out = [];
  while (out.length < count && pool.length) {
    const total = pool.reduce((n, f) => n + weight[f.test], 0);
    [roll, rng] = next(rng);
    let at = roll * total; let index = pool.length - 1;
    for (let i = 0; i < pool.length; i += 1) { at -= weight[pool[i].test]; if (at <= 0) { index = i; break; } }
    out.push({ id: pool[index].id, s: HIDDEN });
    pool.splice(index, 1);
  }
  return [out, rng];
}

// ---------- The prototype ----------
// Why a prototype can or cannot be built: { ok, cost, reason }
export function prototypeInfo(state, designIn) {
  const design = cleanDesign(designIn);
  const cost = prototypeCost(design, statsCtx(state));
  if (!trackOpen(state)) return { ok: false, cost, reason: 'locked' };
  if (state.prototype) return { ok: false, cost, reason: 'busy' };
  if (!carStats(design, statsCtx(state)).buildable) return { ok: false, cost, reason: 'not_buildable' };
  if (state.cash < cost) return { ok: false, cost, reason: 'cash' };
  return { ok: true, cost };
}

export function buildPrototype(state, designIn, price, addNews) {
  const info = prototypeInfo(state, designIn);
  if (!info.ok || !Number.isInteger(price) || price <= 0) return state;
  const design = cleanDesign(designIn);
  const name = freeDesignName(state.models, checkText(design.name, { max: NAME_MAX }).ok ? design.name : '');
  const [faults, rng] = rollFaults(design, state.level, state.rng);
  const prototype = { design: { ...design, id: null, name }, name, price, week: state.week, faults, done: [], queue: [], left: 0 };
  const s = { ...state, rng, prototype, cash: state.cash - info.cost, weekSpend: { ...state.weekSpend, other: state.weekSpend.other + info.cost } };
  return addNews(s, 'info', 'prototype_built', { model: name });
}

// How long a test takes for this brand: the test driver takes a week off, never below one.
export const testWeeks = (state, id) => Math.max(1, T.tests[id].weeks - testWeeksOff(state));

export const testsLeft = (p) => TESTS.filter((id) => !p.done.includes(id) && !p.queue.includes(id));
export const testsCost = (ids) => ids.reduce((n, id) => n + T.tests[id].cost, 0);

// Books one or more tests. They run one after another, each taking its own number of weeks.
export function runTests(state, idsIn) {
  const p = state.prototype;
  if (!p || !Array.isArray(idsIn)) return state;
  const ids = testsLeft(p).filter((id) => idsIn.includes(id));
  const cost = testsCost(ids);
  if (!ids.length || state.cash < cost) return state;
  const queue = [...p.queue, ...ids];
  return {
    ...state, cash: state.cash - cost, weekSpend: { ...state.weekSpend, other: state.weekSpend.other + cost },
    prototype: { ...p, queue, left: p.queue.length ? p.left : testWeeks(state, queue[0]) },
  };
}

// One week at the track: the running test moves on, and reports when it is finished.
export function trackWeek(state, addNews) {
  const p = state.prototype;
  if (!p || !p.queue.length) return state;
  if (p.left > 1) return { ...state, prototype: { ...p, left: p.left - 1 } };
  const [test, ...queue] = p.queue;
  let count = 0;
  const faults = p.faults.map((f) => {
    if (f.s !== HIDDEN || faultById(f.id).test !== test) return f;
    count += 1;
    return { ...f, s: FOUND };
  });
  const s = { ...state, prototype: { ...p, faults, done: [...p.done, test], queue, left: queue.length ? testWeeks(state, queue[0]) : 0 } };
  return addNews(s, count ? 'bad' : 'good', count ? 'test_found' : 'test_clear', { model: p.name, test, count });
}

export const fixCost = (id) => T.fixCost[faultById(id).size];

export function fixFault(state, id) {
  const p = state.prototype;
  const fault = p && p.faults.find((f) => f.id === id);
  if (!fault || fault.s !== FOUND) return state;
  const cost = fixCost(id);
  if (state.cash < cost) return state;
  return {
    ...state, cash: state.cash - cost, weekSpend: { ...state.weekSpend, other: state.weekSpend.other + cost },
    prototype: { ...p, faults: p.faults.map((f) => (f.id === id ? { ...f, s: FIXED } : f)) },
  };
}

export function scrapPrototype(state, addNews) {
  if (!state.prototype) return state;
  return addNews({ ...state, prototype: null }, 'info', 'prototype_scrapped', { model: state.prototype.name });
}

// The share of cars that will carry a fault if the prototype is launched as it stands.
export function hiddenShare(p) {
  return Math.min(T.hiddenMax, Math.round(p.faults.filter((f) => f.s !== FIXED).reduce((n, f) => n + T.faultShare[faultById(f.id).size], 0) * 1000) / 1000);
}

// What the player knows before launching: tests run, problems known and still open.
export function launchSummary(p) {
  return {
    tested: p.done.length, total: TESTS.length,
    untested: TESTS.filter((id) => !p.done.includes(id)),
    open: p.faults.filter((f) => f.s === FOUND).map((f) => f.id),
    fixed: p.faults.filter((f) => f.s === FIXED).length,
    running: p.queue.length > 0,
  };
}

// ---------- The review ----------
// What the price looks like to the buyers who value the car most.
function valueOf(ratings, price) {
  const R = T.review;
  const ratio = Math.min(...BUYERS.map((b) => price / verdict(ratings, price, b, 0, 0).worth));
  return ratio <= R.bargainAt ? 'bargain' : ratio >= R.priceyAt ? 'pricey' : 'fair';
}

// The score a car earns on its ratings alone, 1 to 10.
export function carScore(ratings) {
  const R = T.review;
  const sorted = RATINGS.map((r) => ratings[r]).sort((a, b) => b - a);
  const blend = R.topShare * mean(sorted.slice(0, 3)) + (1 - R.topShare) * mean(sorted);
  return 1 + 9 * clamp((blend - R.low) / (R.high - R.low), 0, 1);
}

/**
 * The magazine's road test of a car as launched.
 * Returns [review, rng]. review: { score, car, week, v, best, worst, value, seen: [fault ids], clean }.
 * `faults` is the prototype's list; a fault that was not fixed may show up in the road test.
 */
export function writeReview(design, level, price, faults, testsDone, week, rngIn, claims = [], press = 0) {
  const R = T.review;
  const st = carStats(design, level);
  let rng = rngIn; let roll; let v;
  const car = carScore(st.ratings);
  const value = valueOf(st.ratings, price);
  let score = car + R.value[value];
  const seen = [];
  for (const f of faults) {
    if (f.s === FIXED) continue;
    const size = faultById(f.id).size;
    [roll, rng] = next(rng);
    if (roll < R.noticeChance[size]) { seen.push(f.id); score -= R.faultPenalty[size]; }
  }
  const clean = testsDone >= TESTS.length && faults.every((f) => f.s === FIXED);
  if (clean) score += R.cleanBonus;
  // Ads that promised what the car does not have: the road tester noticed.
  score -= Math.min(2, claims.length) * B.marketing.reviewPenalty;
  // A press officer on the staff gets the brand a slightly kinder hearing.
  score += press;
  const ranked = [...RATINGS].sort((a, b) => st.ratings[b] - st.ratings[a]);
  [v, rng] = nextInt(rng, R.headlines);
  return [{ score: round1(clamp(score, 1, 10)), car: round1(car), week, v, best: ranked[0], worst: ranked[ranked.length - 1], value, seen, clean, claims: claims.slice(0, 2), press }, rng];
}

// The parts of a review's score, for the "why this score" list.
export function reviewBreakdown(review) {
  const R = T.review;
  return {
    car: review.car,
    value: R.value[review.value],
    faults: -round1(review.seen.reduce((n, id) => n + R.faultPenalty[faultById(id).size], 0)),
    clean: review.clean ? R.cleanBonus : 0,
    ads: -round1((review.claims || []).length * B.marketing.reviewPenalty),
    press: review.press || 0,
  };
}

export const scoreBand = (score) => (score >= 9 ? 'great' : score >= 7 ? 'good' : score >= 5 ? 'fair' : score >= 3 ? 'poor' : 'bad');

// Launch buzz from a review: extra buyers (or fewer) that fade over the first weeks on sale.
export const buzzOf = (score) => clamp((score - T.buzzFrom) * T.buzzPerPoint, T.buzzMin, T.buzzMax);
export function buzzFactor(model, week) {
  if (!model.review) return 1;
  const age = week - model.review.week;
  if (age < 0 || age >= T.buzzWeeks) return 1;
  return 1 + buzzOf(model.review.score) * (1 - age / T.buzzWeeks);
}
export const buzzWeeksLeft = (model, week) => (model.review ? Math.max(0, T.buzzWeeks - (week - model.review.week)) : 0);

/**
 * Launches the prototype. `makeModel(state, design, price, extra)` is the reducer's own way of
 * putting a model on sale; it returns the new state, or the same state if the launch is refused.
 */
export function launchPrototype(state, makeModel, addNews) {
  const p = state.prototype;
  if (!p) return state;
  const [review, rng] = writeReview(p.design, statsCtx(state), p.price, p.faults, p.done.length, state.week, state.rng, state.marketing ? brokenClaims(state, p.design) : [], reviewBonus(state));
  let s = makeModel(state, p.design, p.price, { hiddenFaults: hiddenShare(p), review });
  if (s === state) return state;
  const model = s.models[s.models.length - 1];
  // What the review does to the brand: people hear about the car, and think more or less of the maker.
  const buzz = buzzOf(review.score);
  const lift = Math.max(0, buzz) / T.buzzMax * T.awarenessPerBuzz;
  const rep = (review.score - T.reputationFrom) * T.reputationPerPoint;
  const awareness = Object.fromEntries(Object.entries(s.meters.awareness)
    .map(([region, groups]) => [region, Object.fromEntries(Object.entries(groups).map(([g, v]) => [g, round1(clamp(v + lift, 0, 100))]))]));
  const reputation = Object.fromEntries(Object.entries(s.meters.reputation).map(([g, v]) => [g, Math.round(clamp(v + rep, 0, 100) * 100) / 100]));
  s = {
    ...s, rng, prototype: null, pendingReview: model.id,
    meters: { ...s.meters, awareness, reputation },
    stats: { ...s.stats, bestReview: Math.max(s.stats.bestReview, review.score),
      bestEcoReview: ['hybrid', 'electric'].includes(carStats(p.design, statsCtx(state)).unit) ? Math.max(s.stats.bestEcoReview, review.score) : s.stats.bestEcoReview },
  };
  return addNews(s, review.score >= 7 ? 'good' : review.score >= 5 ? 'info' : 'bad', 'review_out', { model: model.name, score: review.score.toFixed(1) });
}

// ---------- Test results: a real-feeling number for each test, from the car's own stats ----------
export function testResult(test, design, level) {
  const st = carStats(design, level);
  const r = st.ratings;
  if (test === 'brakes') return { metres: Math.round(clamp(60 - r.safety * 0.2 - r.handling * 0.08 + (st.numbers.weight - 1100) / 110, 30, 72)) };
  if (test === 'handling') return { seconds: round1(clamp(101 - r.handling * 0.24 - r.performance * 0.2, 55, 110)) };
  if (test === 'endurance') return { km: Math.round((5200 + r.reliability * 55) / 100) * 100 };
  if (test === 'rough') return { outOf10: clamp(Math.round((r.comfort * 0.6 + r.reliability * 0.4) / 10), 1, 10) };
  return { stars: clamp(Math.round(r.safety / 20 + 0.4), 1, 5) };
}

// ---------- Validation, for saves ----------
export function validateReview(r) {
  return !!r && typeof r === 'object' && typeof r.score === 'number' && r.score >= 1 && r.score <= 10
    && typeof r.car === 'number' && Number.isInteger(r.week) && Number.isInteger(r.v) && r.v >= 0
    && RATINGS.includes(r.best) && RATINGS.includes(r.worst) && ['bargain', 'fair', 'pricey'].includes(r.value)
    && Array.isArray(r.seen) && r.seen.every((id) => !!faultById(id)) && typeof r.clean === 'boolean'
    && (r.claims === undefined || (Array.isArray(r.claims) && r.claims.every((x) => RATINGS.includes(x))))
    && (r.press === undefined || Number.isFinite(r.press));
}

export function validatePrototype(p) {
  if (p === null) return true;
  if (!p || typeof p !== 'object' || typeof p.name !== 'string' || !p.name) return false;
  if (validateDesign(p.design).length || !Number.isInteger(p.price) || p.price <= 0 || !Number.isInteger(p.week)) return false;
  if (!Array.isArray(p.faults) || p.faults.length > T.faultsMax || !p.faults.every((f) => faultById(f.id) && [HIDDEN, FOUND, FIXED].includes(f.s))) return false;
  if (new Set(p.faults.map((f) => f.id)).size !== p.faults.length) return false;
  const all = [...(Array.isArray(p.done) ? p.done : [null]), ...(Array.isArray(p.queue) ? p.queue : [null])];
  if (!all.every((id) => TESTS.includes(id)) || new Set(all).size !== all.length) return false;
  return Number.isInteger(p.left) && p.left >= 0 && (p.queue.length ? p.left >= 1 : p.left === 0);
}
