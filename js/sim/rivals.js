// The six rival brands: how good their cars are for each buyer group, where they sell, how they
// answer a price war, their launches, and the yearly Brand Rankings. Pure.
import { BALANCE as B } from '../data/balance.js';
import { RIVALS } from '../data/rivals.js';
import { BUYER_GROUPS } from '../data/buyers.js';
import { REGION_IDS } from './regions.js';
import { next, nextInt } from './rng.js';

const V = B.rivals;
const USED = B.market.usedCarFit;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function newRivals(seed) {
  let rng = seed | 0 || 1; let gap;
  const nextLaunch = {};
  for (const r of RIVALS) { [gap, rng] = nextInt(rng, V.launchGap[1] - V.launchGap[0]); nextLaunch[r.id] = V.launchGap[0] + gap; }
  return { war: Object.fromEntries(REGION_IDS.map((id) => [id, 0])), nextLaunch, launched: Object.fromEntries(RIVALS.map((r) => [r.id, 0])), rankings: null, ranks: [], values: Object.fromEntries(RIVALS.map((r) => [r.id, r.value])) };
}

export function validateRivals(r) {
  if (!r || !r.war || !r.nextLaunch || !r.launched || !Array.isArray(r.ranks)) return false;
  return REGION_IDS.every((id) => Number.isFinite(r.war[id]) && r.war[id] >= 0 && r.war[id] <= V.warMax + 1e-9)
    && RIVALS.every((x) => Number.isInteger(r.nextLaunch[x.id]) && Number.isInteger(r.launched[x.id]))
    && (r.rankings === null || (Array.isArray(r.rankings.list) && Number.isInteger(r.rankings.year)))
    && r.ranks.every((x) => Number.isInteger(x.year) && Number.isInteger(x.rank))
    && (r.values === undefined || RIVALS.every((x) => Number.isFinite(r.values[x.id])));
}

const years = (week) => week / B.weeksPerYear;

// How well a rival's current cars suit a group.
export function rivalFit(rival, group, week) {
  const base = rival.fit[group];
  return base ? Math.min(V.fitMax, base + rival.growth * years(week)) : USED;
}

// The rivals competing for the brand's buyers in a region right now.
export function activeRivals(state, region) {
  if (state.level < V.activeLevel) return [];
  if (state.level >= V.everywhereLevel) return RIVALS;
  return region === 'portside' || region === 'highlands' ? RIVALS : [];
}

/** What a group in a region compares a new car with: { base (fit to beat), pressure (share off what they pay), rival } */
export function competition(state, region, group) {
  let base = USED; let rival = null;
  for (const r of activeRivals(state, region)) {
    const f = USED + (rivalFit(r, group, state.week) - USED) * V.share;
    if (f > base) { base = f; rival = r.id; }
  }
  const war = state.rivals ? state.rivals.war[region] || 0 : 0;
  const pressure = (rival ? V.pricePressure * clamp((base - USED) / 15, 0, 1) : 0) + (rival ? war : 0);
  return { base, pressure, rival };
}

// ---------- Brand value of the rivals, and the rankings ----------
// A rival's brand value now (kept in the state, moved once a year).
export function rivalValue(state, id) {
  const r = RIVALS.find((x) => x.id === id);
  return state.rivals && state.rivals.values && Number.isFinite(state.rivals.values[id]) ? state.rivals.values[id] : r.value;
}
// At a year end every rival moves part of the way towards its ceiling, which rises with the player's
// level: the big brands grow as the player does, so the rankings stay a race that can be won.
export function growRivals(state) {
  const ceiling = V.valueCeiling[state.level - 1];
  const values = {};
  for (const r of RIVALS) {
    const now = rivalValue(state, r.id);
    const wobble = 1 + 0.05 * Math.sin((state.seed % 97) + r.id.length * 1.7 + years(state.week) * 0.9);
    values[r.id] = Math.max(r.value, Math.round((now + (ceiling * r.share * wobble - now) * V.valueApproach) / 1000) * 1000);
  }
  return { ...state, rivals: { ...state.rivals, values } };
}

// The rankings at a year end: [{ id ('player' or a rival id), value }], best first.
export function rankings(state, playerValue) {
  const list = [{ id: 'player', value: playerValue }, ...RIVALS.map((r) => ({ id: r.id, value: rivalValue(state, r.id) }))];
  return list.sort((a, b) => b.value - a.value);
}

/**
 * The weekly step for rivals: price wars move once a month, and rivals launch cars (news only).
 * `undercut(region)` says whether the player is undercutting in a region this month.
 */
export function rivalsWeek(state, addNews, undercut) {
  let r = state.rivals;
  let s = state;
  if (state.week % B.weeksPerMonth === 0 && state.level >= V.activeLevel) {
    const war = { ...r.war };
    for (const id of REGION_IDS) {
      const fighting = activeRivals(state, id).length > 0;
      const was = war[id];
      war[id] = fighting && undercut(id) ? Math.min(V.warMax, Math.round((was + V.warStep) * 1000) / 1000) : Math.max(0, Math.round((was - V.warStep / 2) * 1000) / 1000);
      if (was === 0 && war[id] > 0) s = addNews(s, 'bad', 'price_war', { region: id });
    }
    r = { ...r, war };
  }
  let rng = s.rng;
  const nextLaunch = { ...r.nextLaunch }; const launched = { ...r.launched };
  for (const rival of RIVALS) {
    if (state.week < nextLaunch[rival.id]) continue;
    let gap; [gap, rng] = nextInt(rng, V.launchGap[1] - V.launchGap[0]);
    nextLaunch[rival.id] = state.week + V.launchGap[0] + gap;
    const groups = Object.keys(rival.fit);
    let pick; [pick, rng] = next(rng);
    s = addNews(s, 'info', 'rival_launch', { rival: rival.id, car: launched[rival.id] % 8, group: groups[Math.floor(pick * groups.length)] });
    launched[rival.id] += 1;
  }
  return { ...s, rng, rivals: { ...r, nextLaunch, launched } };
}

// At a year end: the rankings are published, the player's place is remembered, and goals are ticked.
export function yearRankings(stateIn, playerValue, year, addNews) {
  const state = growRivals(stateIn);
  const list = rankings(state, playerValue);
  const rank = list.findIndex((x) => x.id === 'player') + 1;
  let s = { ...state, rivals: { ...state.rivals, rankings: { year, list }, ranks: [...state.rivals.ranks, { year, rank }].slice(-60) } };
  const flags = { ...s.flags };
  if (rank <= 3 && s.level >= 3) flags.rankedTopThree = true;
  if (rank === 1 && s.level >= 4) flags.rankedFirst = true;
  s = { ...s, flags };
  return addNews(s, rank <= 3 ? 'good' : 'info', 'rankings', { rank, year });
}
export { BUYER_GROUPS };
