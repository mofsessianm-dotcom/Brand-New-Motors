// Level 4: the motorsport championship, the yearly auto show, awards night, the Motoring Standards
// Board's rules, and recalls. Pure.
import { BALANCE as B } from '../data/balance.js';
import { RIVALS, AWARD_RIVALS } from '../data/rivals.js';
import { BUYERS, BUYER_GROUPS } from '../data/buyers.js';
import { RATINGS } from '../data/parts.js';
import { carStats } from './car.js';
import { statsCtx } from './research.js';
import { next } from './rng.js';

const MS = B.motorsport;
const AS = B.autoShow;
const AW = B.awards;
const RU = B.rules;
const years = (week) => week / B.weeksPerYear;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round2 = (v) => Math.round(v * 100) / 100;

export const newLevel4 = () => ({
  team: null,            // { model, budget } while entered for the season
  season: null,          // { year, races: [{ week, pos, n, order }], points: { player, <rival ids> } }; order: every team, first to last
  titles: 0,
  seasons: 0,            // seasons the team has finished: experience makes it faster
  show: null,            // { model, stand } booked for this year's auto show
  shows: [],             // years shown at
  awards: [],            // [{ year, id, model }]
  rules: [],             // [{ rating, min, from }]
  nextRule: null,        // week the next rule is announced
  recalled: [],          // model ids recalled
  night: null,           // the latest awards night: { year, results: [{ id, winner: 'player' | rival id, model }], seen }
});

export function validateLevel4(x) {
  if (!x || !Number.isInteger(x.titles) || !Array.isArray(x.shows) || !Array.isArray(x.awards) || !Array.isArray(x.rules) || !Array.isArray(x.recalled)) return false;
  if (x.team !== null && !(x.team && Number.isInteger(x.team.model) && [0, 1, 2].includes(x.team.budget))) return false;
  if (x.season !== null && !(x.season && Number.isInteger(x.season.year) && Array.isArray(x.season.races) && x.season.points)) return false;
  if (x.show !== null && !(x.show && (Number.isInteger(x.show.model) || Number.isInteger(x.show.design)) && ['small', 'large'].includes(x.show.stand))) return false;
  if (x.night != null && !(Number.isInteger(x.night.year) && Array.isArray(x.night.results) && typeof x.night.seen === 'boolean'
    && x.night.results.every((r) => typeof r.id === 'string' && typeof r.winner === 'string'))) return false;
  return x.rules.every((r) => RATINGS.includes(r.rating) && Number.isInteger(r.min) && Number.isInteger(r.from)) && (x.nextRule === null || Number.isInteger(x.nextRule));
}

const raise = (meters, groups, aw, rep) => {
  const awareness = Object.fromEntries(Object.entries(meters.awareness).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([g, x]) => [g, groups.includes(g) ? round2(clamp(x + aw, 0, 100)) : x]))]));
  const reputation = Object.fromEntries(Object.entries(meters.reputation).map(([g, x]) => [g, groups.includes(g) ? round2(clamp(x + rep, 0, 100)) : x]));
  return { ...meters, awareness, reputation };
};

// ---------- Motorsport ----------
export function teamInfo(state, model, budget) {
  const m = state.models.find((x) => x.id === model);
  if (state.level < MS.level) return { ok: false, reason: 'level' };
  if (state.level4.team) return { ok: false, reason: 'entered' };
  if (!m || ![0, 1, 2].includes(budget)) return { ok: false, reason: 'invalid' };
  if (state.cash < MS.entry) return { ok: false, reason: 'cash', cost: MS.entry };
  return { ok: true, cost: MS.entry };
}
export function enterTeam(state, model, budget, addNews) {
  if (!teamInfo(state, model, budget).ok) return state;
  const year = Math.floor(state.week / B.weeksPerYear) + 1;
  const season = state.level4.season && state.level4.season.year === year ? state.level4.season : { year, races: [], points: { player: 0, ...Object.fromEntries(RIVALS.map((r) => [r.id, 0])) } };
  const s = { ...state, cash: state.cash - MS.entry, weekSpend: { ...state.weekSpend, other: state.weekSpend.other + MS.entry }, level4: { ...state.level4, team: { model, budget }, season } };
  return addNews(s, 'good', 'team_entered', {});
}
export function leaveTeam(state, addNews) {
  if (!state.level4.team) return state;
  return addNews({ ...state, level4: { ...state.level4, team: null } }, 'info', 'team_left', {});
}
export const teamWeeklyCost = (state) => (state.level4 && state.level4.team ? MS.budgets[state.level4.team.budget] : 0);

// How fast the team's car is, before luck.
export function teamPace(state) {
  const t = state.level4.team;
  const m = t && state.models.find((x) => x.id === t.model);
  if (!m) return 0;
  const r = carStats(m.design, statsCtx(state)).ratings;
  const driver = state.staff && state.staff.stars.includes('reyes') ? MS.driverPace : 0;
  return 0.5 * r.performance + 0.3 * r.handling + 0.2 * r.reliability + MS.budgetPace[t.budget] + driver + teamExperience(state);
}
// What finished seasons add to the team's pace.
export const teamExperience = (state) => MS.experiencePace * Math.min(MS.experienceMax, state.level4.seasons || 0);
export const rivalPace = (rival, week) => Math.min(MS.rivalPaceMax, MS.rivalPace + MS.rivalGrowth * years(week)) + (rival.fit.thrill ? 4 : 0);
export const raceWeek = (i) => 3 + i * MS.raceGap; // week of the year (1-based is 0-based + 1)

// A race weekend: positions for the player and the six rival teams.
export function runRace(state, rngIn) {
  let rng = rngIn; let roll;
  const m = state.models.find((x) => x.id === state.level4.team.model);
  const rel = carStats(m.design, statsCtx(state)).ratings.reliability;
  [roll, rng] = next(rng);
  const dnf = roll < clamp((MS.dnfFrom - rel) / MS.dnfShare, 0, 0.5);
  const field = [];
  [roll, rng] = next(rng);
  field.push({ id: 'player', pace: dnf ? -1 : teamPace(state) + (roll - 0.5) * 2 * MS.luck });
  for (const r of RIVALS) { [roll, rng] = next(rng); field.push({ id: r.id, pace: rivalPace(r, state.week) + (roll - 0.5) * 2 * MS.luck }); }
  field.sort((a, b) => b.pace - a.pace);
  return [field.map((f) => f.id), dnf, rng];
}

export function motorsportWeek(state, addNews) {
  const l4 = state.level4;
  if (!l4.team || !l4.season) return state;
  if (!state.models.some((m) => m.id === l4.team.model)) return { ...state, level4: { ...l4, team: null } };
  // Races are on fixed dates; a team that joins mid-season starts from the next one.
  const inYear = state.week % B.weeksPerYear;
  const i = [...Array(MS.races).keys()].find((k) => raceWeek(k) === inYear);
  if (i === undefined || l4.season.races.some((r) => r.n === i)) return state;
  const [order, dnf, rng] = runRace(state, state.rng);
  const points = { ...l4.season.points };
  order.forEach((id, n) => { points[id] = (points[id] || 0) + MS.points[n]; });
  const pos = dnf ? 0 : order.indexOf('player') + 1;
  // The whole finishing order is kept for the season, so the race can be watched afterwards.
  let s = { ...state, rng, level4: { ...l4, season: { ...l4.season, races: [...l4.season.races, { week: state.week, pos, n: i, order, model: l4.team.model }], points } } };
  if (pos === 1 || pos === 2 || pos === 3) s = { ...s, meters: raise(s.meters, ['thrill', 'executives', 'first_timers'], MS.raceAwareness * (4 - pos), 0) };
  return addNews(s, pos === 1 ? 'good' : pos ? 'info' : 'bad', dnf ? 'race_dnf' : 'race_result', { race: i + 1, pos });
}

// The season ends with the year: the champion is crowned.
export function seasonEnd(state, addNews) {
  const l4 = state.level4;
  if (!l4.season || !l4.season.races.length) return state;
  const table = Object.entries(l4.season.points).sort((a, b) => b[1] - a[1]);
  const won = table[0][0] === 'player';
  let s = { ...state, level4: { ...l4, season: null, titles: l4.titles + (won ? 1 : 0), seasons: (l4.seasons || 0) + 1 } };
  if (won) {
    s = { ...s, flags: { ...s.flags, motorsportSeasonWon: true }, meters: raise(s.meters, BUYER_GROUPS, MS.winAwareness, MS.winReputation) };
    return addNews(s, 'good', 'season_won', { points: table[0][1] });
  }
  return addNews(s, 'info', 'season_over', { pos: table.findIndex((r) => r[0] === 'player') + 1 });
}
// A new season starts with the year for a team still entered.
export function seasonStart(state) {
  const l4 = state.level4;
  if (!l4.team) return state;
  const year = Math.floor(state.week / B.weeksPerYear) + 1;
  return { ...state, level4: { ...l4, season: { year, races: [], points: { player: 0, ...Object.fromEntries(RIVALS.map((r) => [r.id, 0])) } } } };
}

// ---------- The auto show ----------
// `concept`: at Level 5 the car shown can be a saved design that is not on sale (then `model` is its design id).
export function showInfo(state, model, stand, concept = false) {
  if (state.level < AS.level) return { ok: false, reason: 'level' };
  const year = Math.floor(state.week / B.weeksPerYear) + 1;
  if (state.level4.show || state.level4.shows.includes(year) || state.week % B.weeksPerYear > AS.week) return { ok: false, reason: 'booked' };
  if (concept && state.level < B.maxLevel) return { ok: false, reason: 'level' };
  if (!(concept ? state.designs.some((d) => d.id === model) : state.models.some((m) => m.id === model)) || !AS.stands[stand]) return { ok: false, reason: 'invalid' };
  if (state.cash < AS.stands[stand]) return { ok: false, reason: 'cash', cost: AS.stands[stand] };
  return { ok: true, cost: AS.stands[stand] };
}
export function bookShow(state, model, stand, addNews, concept = false) {
  const info = showInfo(state, model, stand, concept);
  if (!info.ok) return state;
  const show = concept ? { design: model, stand } : { model, stand };
  const s = { ...state, cash: state.cash - info.cost, weekSpend: { ...state.weekSpend, marketing: state.weekSpend.marketing + info.cost }, level4: { ...state.level4, show } };
  return addNews(s, 'info', 'show_booked', {});
}
export function showWeek(state, addNews) {
  const l4 = state.level4;
  if (!l4.show || state.week % B.weeksPerYear !== AS.week) return state;
  // A concept car (Level 5) is a saved design, not a model on sale: twice the effect, and more Identity.
  const concept = Number.isInteger(l4.show.design);
  const m = concept ? state.designs.find((d) => d.id === l4.show.design) : state.models.find((x) => x.id === l4.show.model);
  const year = Math.floor(state.week / B.weeksPerYear) + 1;
  let s = { ...state, level4: { ...l4, show: null, shows: [...l4.shows, year], concepts: (l4.concepts || 0) + (concept ? 1 : 0) } };
  if (!m) return s;
  const design = concept ? m : m.design;
  const boost = concept ? B.legend.conceptBoost : 1;
  const r = carStats(design, statsCtx(state)).ratings;
  const best = RATINGS.slice().sort((a, b) => r[b] - r[a])[0];
  const fans = BUYERS.filter((b) => b.likes.includes(best)).map((b) => b.id);
  s = { ...s, meters: raise(s.meters, BUYER_GROUPS, AS.awareness[l4.show.stand] * boost, 0) };
  s = { ...s, meters: raise(s.meters, fans, 0, AS.reputation * boost) };
  s = { ...s, meters: { ...s.meters, identity: clamp(s.meters.identity + AS.identity + (concept ? B.legend.conceptIdentity : 0), 0, 100) } };
  return addNews(s, 'good', concept ? 'concept_shown' : 'show_done', { model: m.name });
}

// ---------- Awards night ----------
export const AWARD_IDS = ['car_of_year', 'greenest', 'safest', 'best_value'];

// The ceremony has been watched (or skipped).
export function closeAwards(state) {
  const n = state.level4.night;
  if (!n || n.seen) return state;
  return { ...state, level4: { ...state.level4, night: { ...n, seen: true } } };
}

// At a year end: the brand's best cars against the rivals' best. Returns the new state.
export function awardsNight(state, year, addNews) {
  if (state.level < AW.level) return state;
  const age = Math.max(0, years(state.week) - 8);
  const onSale = state.models.filter((m) => m.onSale);
  if (!onSale.length) return state;
  const stats = onSale.map((m) => ({ m, r: carStats(m.design, statsCtx(state)).ratings }));
  const won = [];
  const thisYear = state.models.filter((m) => m.review && Math.floor(m.review.week / B.weeksPerYear) + 1 === year);
  const top = thisYear.sort((a, b) => b.review.score - a.review.score)[0];
  if (top && top.review.score >= AW.carOfYear.review + AW.carOfYear.rise * age) won.push({ id: 'car_of_year', model: top.id });
  const green = stats.sort((a, b) => b.r.efficiency - a.r.efficiency)[0];
  if (green.r.efficiency >= AW.greenest.efficiency + AW.greenest.rise * age) won.push({ id: 'greenest', model: green.m.id });
  const safe = stats.sort((a, b) => b.r.safety - a.r.safety)[0];
  if (safe.r.safety >= AW.safest.safety + AW.safest.rise * age) won.push({ id: 'safest', model: safe.m.id });
  const value = thisYear.filter((m) => m.review.value === 'bargain').sort((a, b) => b.review.score - a.review.score)[0];
  if (value && value.review.score >= AW.value.review + AW.value.rise * age) won.push({ id: 'best_value', model: value.id });
  // The whole night, category by category, for the ceremony: the player's car, or a rival's when it did not win.
  const results = AWARD_IDS.map((id) => { const w = won.find((x) => x.id === id); return w ? { id, winner: 'player', model: w.model } : { id, winner: AWARD_RIVALS[id], model: null }; });
  let s = { ...state, level4: { ...state.level4, awards: [...state.level4.awards, ...won.map((w) => ({ year, ...w }))].slice(-60), night: { year, results, seen: false } } };
  for (const w of won) {
    s = { ...s, meters: raise(s.meters, BUYER_GROUPS, AW.awareness, AW.reputation) };
    s = addNews(s, 'good', 'award_won', { award: w.id, model: (state.models.find((m) => m.id === w.model) || {}).name || '' });
  }
  if (!won.length) s = addNews(s, 'info', 'awards_none', {});
  return s;
}

// ---------- The Motoring Standards Board ----------
export function rulesWeek(state, addNews) {
  if (state.level < RU.level) return state;
  let l4 = state.level4;
  let s = state;
  if (l4.nextRule === null) l4 = { ...l4, nextRule: state.week + 24 };
  if (state.week >= l4.nextRule && l4.rules.length < RU.schedule.length) {
    const rule = { ...RU.schedule[l4.rules.length], from: state.week + RU.notice };
    l4 = { ...l4, rules: [...l4.rules, rule], nextRule: state.week + RU.gap };
    s = addNews({ ...s, level4: l4 }, 'bad', 'rule_announced', { rating: rule.rating, min: rule.min, weeks: RU.notice });
  } else s = { ...s, level4: l4 };
  return s;
}
// The rules a car's ratings break: those already in force, or (with `soon`) announced too.
export function brokenRules(state, ratings, soon = false) {
  if (!state.level4) return [];
  return state.level4.rules.filter((r) => (soon || state.week >= r.from) && ratings[r.rating] < r.min);
}
// Fines and lost Reputation for every model on sale breaking a rule in force: { fine, reputation }.
export function rulePenalties(state) {
  if (!state.level4 || !state.level4.rules.length) return { fine: 0, reputation: 0, models: [] };
  const bad = state.models.filter((m) => m.onSale && brokenRules(state, carStats(m.design, statsCtx(state)).ratings).length);
  return { fine: bad.length * RU.fine, reputation: bad.length * RU.reputation, models: bad.map((m) => m.id) };
}

// ---------- Recalls ----------
// Once a month at Level 4: a model on sale with too many hidden faults forces a decision.
export function recallCheck(state) {
  const R = B.recalls;
  if (state.level < R.level || state.events.open || state.week % B.weeksPerMonth !== 2) return state;
  const m = state.models.find((x) => x.onSale && x.hiddenFaults >= R.faultsAt && !state.level4.recalled.includes(x.id) && x.sold > 0);
  if (!m) return state;
  return { ...state, events: { ...state.events, open: { id: 'recall', week: state.week, model: m.id } } };
}
export function recallCost(state, model) {
  const m = state.models.find((x) => x.id === model);
  return m ? Math.round((m.sold * carStats(m.design, statsCtx(state)).numbers.cost * B.recalls.costShare) / 100) * 100 : 0;
}
export { raise };
