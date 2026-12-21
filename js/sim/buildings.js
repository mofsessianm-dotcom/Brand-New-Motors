// Company buildings: things worth saving for once the business earns. Each has three levels, bought
// one at a time with cash, unlocked by brand level, with a weekly running cost and an effect that
// grows with each level. Pure.
import { BALANCE as B } from '../data/balance.js';
import { BUILDING_IDS, BUILDING_TIERS } from '../data/buildings.js';

const BB = B.buildings;

export const newBuildings = () => Object.fromEntries(BUILDING_IDS.map((id) => [id, 0]));

export function validateBuildings(b) {
  return !!b && typeof b === 'object' && BUILDING_IDS.every((id) => Number.isInteger(b[id]) && b[id] >= 0 && b[id] <= BUILDING_TIERS);
}

export const buildingTier = (state, id) => (state.buildings ? state.buildings[id] || 0 : 0);
// A value from a list indexed by building level: 0 when not built.
const atTier = (list, tier) => (tier > 0 ? list[tier - 1] : 0);

// What buying the next level of a building would take: { tier, max, next: { level, cost, upkeep } | null, ok, reason }.
// reason: 'max' (all three built), 'level' (the brand needs a higher level), 'cash'.
export function buildingInfo(state, id) {
  const cfg = BB[id];
  const tier = buildingTier(state, id);
  if (tier >= BUILDING_TIERS) return { tier, max: true, next: null, ok: false, reason: 'max' };
  const next = { tier: tier + 1, level: cfg.level[tier], cost: cfg.cost[tier], upkeep: cfg.upkeep[tier] };
  if (state.level < next.level) return { tier, max: false, next, ok: false, reason: 'level' };
  if (state.cash < next.cost) return { tier, max: false, next, ok: false, reason: 'cash' };
  return { tier, max: false, next, ok: true, reason: null };
}

export function buyBuilding(state, id, addNews) {
  if (!BUILDING_IDS.includes(id)) return state;
  const info = buildingInfo(state, id);
  if (!info.ok) return state;
  const s = { ...state, cash: state.cash - info.next.cost, buildings: { ...state.buildings, [id]: info.next.tier }, weekSpend: { ...state.weekSpend, other: state.weekSpend.other + info.next.cost } };
  return addNews(s, 'good', info.next.tier === 1 ? 'building_built' : 'building_upgraded', { building: id, tier: info.next.tier });
}

// Everything the buildings add up to. ratings: points on every car; faultCut: share of factory faults
// removed; demand: share added to every region's orders; models: extra models allowed on sale;
// reputation: Reputation gained a week with every buyer group.
export function buildingBonus(state) {
  const out = { ratings: {}, faultCut: 0, demand: 0, models: 0, reputation: 0 };
  if (!state.buildings) return out;
  for (const id of BUILDING_IDS) {
    const tier = state.buildings[id];
    if (!tier) continue;
    const cfg = BB[id];
    for (const [r, list] of Object.entries(cfg.ratings || {})) out.ratings[r] = (out.ratings[r] || 0) + atTier(list, tier);
    if (cfg.faultCut) out.faultCut += atTier(cfg.faultCut, tier);
    if (cfg.demand) out.demand += atTier(cfg.demand, tier);
    if (cfg.models) out.models += cfg.models.slice(0, tier).reduce((a, b) => a + b, 0);
    if (cfg.reputation) out.reputation += atTier(cfg.reputation, tier);
  }
  return out;
}

// What one level of a building does, for the screen: { ratings: { style: 3, ... }, demand, faultCut, models, reputation }.
export function tierEffect(id, tier) {
  const cfg = BB[id];
  const out = {};
  if (cfg.ratings) out.ratings = Object.fromEntries(Object.entries(cfg.ratings).map(([r, list]) => [r, atTier(list, tier)]));
  for (const key of ['demand', 'faultCut', 'reputation']) if (cfg[key]) out[key] = atTier(cfg[key], tier);
  if (cfg.models) out.models = cfg.models.slice(0, tier).reduce((a, b) => a + b, 0);
  return out;
}

// The weekly running cost of every building.
export function buildingsUpkeep(state) {
  if (!state.buildings) return 0;
  return BUILDING_IDS.reduce((n, id) => n + atTier(BB[id].upkeep, state.buildings[id]), 0);
}

// What the buildings have cost so far, for the screen.
export function buildingsSpent(state) {
  if (!state.buildings) return 0;
  return BUILDING_IDS.reduce((n, id) => n + BB[id].cost.slice(0, state.buildings[id]).reduce((a, b) => a + b, 0), 0);
}

// Run once a week: the headquarters slowly lifts Reputation with every buyer group, up to a ceiling.
export function buildingsWeek(state) {
  const rep = buildingBonus(state).reputation;
  if (!rep) return state;
  const cap = BB.headquarters.reputationMax;
  const reputation = { ...state.meters.reputation };
  let changed = false;
  for (const g of Object.keys(reputation)) {
    if (reputation[g] >= cap) continue;
    reputation[g] = Math.round(Math.min(cap, reputation[g] + rep) * 100) / 100;
    changed = true;
  }
  return changed ? { ...state, meters: { ...state.meters, reputation } } : state;
}
