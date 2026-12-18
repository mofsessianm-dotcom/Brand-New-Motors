// Level 5: the Legend ceremony's story, told from the brand's real history, and the endless challenges
// that follow it. Pure.
import { BALANCE as B } from '../data/balance.js';
import { REGION_IDS } from './regions.js';
import { overallReputation } from './meters.js';
import { nextInt } from './rng.js';

const L = B.legend;
export const newLegend = () => ({ week: null, challenge: null, done: 0, rank1Streak: 0 });
export function validateLegend(x) {
  return !!x && (x.week === null || Number.isInteger(x.week)) && Number.isInteger(x.done) && Number.isInteger(x.rank1Streak)
    && (x.challenge === null || (x.challenge && L.challenges.some((c) => c.id === x.challenge.id) && Number.isInteger(x.challenge.from) && Number.isFinite(x.challenge.base)));
}

// The brand's story, from what actually happened.
export function legendStory(state) {
  const models = state.models.slice().sort((a, b) => a.launchedWeek - b.launchedWeek);
  const first = models.find((m) => m.sold > 0) || models[0] || null;
  const reviewed = models.filter((m) => m.review).sort((a, b) => b.review.score - a.review.score);
  const seller = models.slice().sort((a, b) => b.sold - a.sold)[0] || null;
  const awards = state.level4 ? state.level4.awards : [];
  const ranks = state.rivals ? state.rivals.ranks : [];
  return {
    brand: state.brand.name,
    years: Math.max(1, Math.round(state.week / B.weeksPerYear)),
    first: first ? { id: first.id, name: first.name, week: first.launchedWeek } : null,
    best: reviewed[0] ? { id: reviewed[0].id, name: reviewed[0].name, score: reviewed[0].review.score } : null,
    seller: seller && seller.sold ? { id: seller.id, name: seller.name, sold: seller.sold } : null,
    carsSold: state.stats.carsSold,
    models: models.length,
    awards: awards.length,
    titles: state.level4 ? state.level4.titles : 0,
    bestRank: ranks.length ? Math.min(...ranks.map((r) => r.rank)) : null,
    regions: REGION_IDS.filter((id) => state.regions && state.regions.sold[id] > 0).length,
  };
}

// Reaching Level 5: the ceremony is due, and the first challenge is set.
export function becomeLegend(state) {
  if (state.legend.week !== null) return state;
  return nextChallenge({ ...state, legend: { ...state.legend, week: state.week } });
}

// ---------- Endless challenges ----------
// Where a challenge stands now, from what it measures: { value, target, met }.
export function challengeProgress(state, ch = state.legend.challenge) {
  if (!ch) return null;
  const def = L.challenges.find((c) => c.id === ch.id);
  let value = 0;
  if (ch.id === 'sell_year') value = state.stats.carsSold - ch.base;
  else if (ch.id === 'title') value = (state.level4 ? state.level4.titles : 0) - ch.base;
  else if (ch.id === 'review_95') value = Math.max(0, ...state.models.filter((m) => m.review && m.review.week >= ch.from).map((m) => m.review.score));
  else if (ch.id === 'reputation') value = Math.floor(overallReputation(state));
  else if (ch.id === 'models') value = state.models.filter((m) => m.onSale).length;
  else if (ch.id === 'awards_year') value = (state.level4 ? state.level4.awards.length : 0) - ch.base;
  else if (ch.id === 'number_one') value = state.rivals.ranks.filter((r) => r.year * B.weeksPerYear > ch.from && r.rank === 1).length;
  else if (ch.id === 'dealers') value = Object.values(state.regions.dealers).reduce((n, d) => n + d.open, 0);
  return { value, target: def.target, met: value >= def.target };
}

const baseOf = (state, id) => (id === 'sell_year' ? state.stats.carsSold : id === 'title' ? state.level4.titles : id === 'awards_year' ? state.level4.awards.length : 0);

export function nextChallenge(state) {
  let rng = state.rng; let pick;
  const pool = L.challenges.filter((c) => !state.legend.challenge || c.id !== state.legend.challenge.id);
  [pick, rng] = nextInt(rng, pool.length);
  const id = pool[pick].id;
  return { ...state, rng, legend: { ...state.legend, challenge: { id, from: state.week, base: baseOf(state, id) } } };
}

// Checked every week after the ceremony: a met challenge pays its reward, and the next one is set.
export function challengeWeek(state, addNews) {
  if (state.legend.week === null || !state.legend.challenge) return state;
  const p = challengeProgress(state);
  if (!p || !p.met) return state;
  const def = L.challenges.find((c) => c.id === state.legend.challenge.id);
  const reputation = Object.fromEntries(Object.entries(state.meters.reputation).map(([g, v]) => [g, Math.min(100, Math.round((v + L.rewardReputation) * 100) / 100)]));
  let s = { ...state, cash: state.cash + def.reward, meters: { ...state.meters, reputation }, legend: { ...state.legend, done: state.legend.done + 1 } };
  s = addNews(s, 'good', 'challenge_done', { challenge: def.id, cash: def.reward });
  return nextChallenge(s);
}
