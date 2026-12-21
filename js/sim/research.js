// Research: seven branches, five tiers, one project at a time. What the brand has researched also
// travels with car stats as a "stats context", so every car gets the bonuses. Pure.
import { BALANCE as B } from '../data/balance.js';
import { BRANCHES, RESEARCH } from '../data/research.js';
import { FOCUS_AREAS } from '../data/focus.js';
import { RATINGS } from '../data/parts.js';
import { staffRatings, staffFaultCut } from './staff.js';
import { buildingBonus } from './buildings.js';
import { BUILDING_IDS } from '../data/buildings.js';

const R = B.research;

export const newResearch = () => ({ done: Object.fromEntries(BRANCHES.map((b) => [b, 0])), project: null });

export function validateResearch(r) {
  if (!r || !r.done || !BRANCHES.every((b) => Number.isInteger(r.done[b]) && r.done[b] >= 0 && r.done[b] <= 5)) return false;
  const p = r.project;
  return p === null || (p && BRANCHES.includes(p.branch) && Number.isInteger(p.tier) && p.tier === r.done[p.branch] + 1 && p.tier <= 5
    && Number.isFinite(p.left) && p.left > 0 && Number.isInteger(p.total) && p.total > 0);
}

// Everything the tiers done add up to.
export function researchBonus(research) {
  const out = { ratings: Object.fromEntries(RATINGS.map((r) => [r, 0])), weight: 0, faultCut: 0, upgradeCut: 0, cellCut: 0, range: 0, tech: 0, hybrid: false, electric: false, inhouse: false };
  if (!research) return out;
  for (const branch of BRANCHES) {
    for (let i = 0; i < research.done[branch]; i += 1) {
      const fx = RESEARCH[branch][i];
      for (const [r, v] of Object.entries(fx.ratings || {})) out.ratings[r] += v;
      for (const key of ['weight', 'faultCut', 'upgradeCut', 'cellCut', 'range', 'tech']) out[key] += fx[key] || 0;
      if (fx.unlock) out[fx.unlock] = true;
    }
  }
  out.faultCut = Math.min(0.8, out.faultCut);
  return out;
}

// The stats context: the brand's level and research bonus, the same object for the same research
// so it can be passed everywhere a level used to be. car.js reads `level` and `bonus` from it.
const cache = new WeakMap();
// The staff add to it too: the Design team and star hires put points on every car, and the Factory
// team and the production chief cut faults. So do the company buildings (Design Studio, Proving Ground,
// Wind Tunnel, Training Academy).
export function statsCtx(state) {
  if (!state.research) return state.level;
  let byKey = cache.get(state.research);
  if (!byKey) { byKey = new Map(); cache.set(state.research, byKey); }
  const st = state.staff;
  const bld = state.buildings ? BUILDING_IDS.map((id) => state.buildings[id]).join('') : '';
  const key = st ? `${state.level}|${st.teams.design.size}.${st.teams.design.skill}|${st.teams.factory.size}.${st.teams.factory.skill}|${st.stars.join(',')}|${bld}` : `${state.level}|${bld}`;
  let ctx = byKey.get(key);
  if (!ctx) {
    const bonus = researchBonus(state.research);
    const extra = staffRatings(state);
    const built = buildingBonus(state);
    const ratings = { ...bonus.ratings };
    for (const [r, v] of Object.entries(extra)) ratings[r] = (ratings[r] || 0) + v;
    for (const [r, v] of Object.entries(built.ratings)) ratings[r] = (ratings[r] || 0) + v;
    ctx = { level: state.level, bonus: { ...bonus, ratings, faultCut: Math.min(0.85, bonus.faultCut + staffFaultCut(state) + built.faultCut), hybrid: bonus.hybrid && state.level >= R.hybridLevel, electric: bonus.electric && state.level >= R.electricLevel, inhouse: bonus.inhouse && state.level >= R.inhouseLevel } };
    byKey.set(key, ctx);
  }
  return ctx;
}
export const levelOf = (ctx) => (ctx && typeof ctx === 'object' ? ctx.level : ctx);
export const bonusOf = (ctx) => (ctx && typeof ctx === 'object' ? ctx.bonus : null);

// The share taken off a branch by the brand's focus areas.
export function focusDiscount(state, branch) {
  return state.brand.focus.reduce((n, id) => n + ((((FOCUS_AREAS.find((f) => f.id === id) || {}).research || {})[branch]) || 0), 0);
}

// Why the next tier of a branch can or cannot be started: { ok, tier, cost, weeks, reason, level }
export function projectInfo(state, branch) {
  if (!BRANCHES.includes(branch)) return { ok: false, reason: 'invalid' };
  const tier = state.research.done[branch] + 1;
  if (tier > 5) return { ok: false, reason: 'max', tier: 5 };
  const cost = Math.round((R.cost[tier - 1] * (1 - focusDiscount(state, branch))) / 50) * 50;
  const weeks = R.weeks[tier - 1];
  const level = R.tierLevel[tier - 1];
  if (state.level < Math.max(R.unlockLevel, level)) return { ok: false, reason: 'level', tier, cost, weeks, level };
  if (state.research.project) return { ok: false, reason: 'busy', tier, cost, weeks };
  if (state.cash < cost) return { ok: false, reason: 'cash', tier, cost, weeks };
  return { ok: true, tier, cost, weeks };
}

export function startProject(state, branch, addNews) {
  const info = projectInfo(state, branch);
  if (!info.ok) return state;
  const s = { ...state, cash: state.cash - info.cost, weekSpend: { ...state.weekSpend, other: state.weekSpend.other + info.cost },
    research: { ...state.research, project: { branch, tier: info.tier, left: info.weeks, total: info.weeks } } };
  return addNews(s, 'info', 'research_started', { branch, tier: info.tier });
}

export function cancelProject(state, addNews) {
  const p = state.research.project;
  if (!p) return state;
  return addNews({ ...state, research: { ...state.research, project: null } }, 'info', 'research_cancelled', { branch: p.branch, tier: p.tier });
}

// One week in the lab. `speed` is weeks of progress made in one week (1 until there is a research team).
export function researchWeek(state, addNews, speed = 1) {
  const p = state.research.project;
  if (!p) return state;
  const left = Math.round((p.left - speed) * 100) / 100;
  if (left > 0) return { ...state, research: { ...state.research, project: { ...p, left } } };
  const done = { ...state.research.done, [p.branch]: p.tier };
  let s = { ...state, research: { done, project: null } };
  const fx = RESEARCH[p.branch][p.tier - 1];
  if (fx.tech) s = { ...s, tech: s.tech + fx.tech };
  return addNews(s, 'good', 'research_done', { branch: p.branch, tier: p.tier });
}

export { BRANCHES };
