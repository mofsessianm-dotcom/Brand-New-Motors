// Regions and dealerships. The brand sells in Portside from the start, and in another region only
// through dealerships there. Orders carry their region as "group@region" (Portside orders are just
// the group, as they always were). Pure.
import { BALANCE as B } from '../data/balance.js';
import { REGIONS_DATA, regionById } from '../data/regions.js';
import { BUYERS, BUYER_GROUPS } from '../data/buyers.js';

const R = B.regions;
export const REGION_IDS = REGIONS_DATA.map((r) => r.id);
const AWAY = REGION_IDS.filter((id) => id !== 'portside');

export const newRegions = () => ({
  dealers: Object.fromEntries(AWAY.map((id) => [id, { open: 0, closed: 0 }])),
  sold: Object.fromEntries(REGION_IDS.map((id) => [id, 0])),
});

export function validateRegions(r) {
  if (!r || !r.dealers || !r.sold) return false;
  return AWAY.every((id) => r.dealers[id] && Number.isInteger(r.dealers[id].open) && Number.isInteger(r.dealers[id].closed)
    && r.dealers[id].open >= 0 && r.dealers[id].closed >= 0 && r.dealers[id].open + r.dealers[id].closed <= R.dealersMax)
    && REGION_IDS.every((id) => Number.isInteger(r.sold[id]) && r.sold[id] >= 0);
}

// ---------- Orders ----------
export const orderKey = (group, region) => (region === 'portside' ? group : `${group}@${region}`);
export function parseOrder(key) {
  const [group, region = 'portside'] = String(key).split('@');
  return { group, region };
}
export const validOrder = (key) => { const o = parseOrder(key); return BUYER_GROUPS.includes(o.group) && REGION_IDS.includes(o.region); };

// ---------- Which regions ----------
const dealersOf = (state, id) => (state.regions && state.regions.dealers[id]) || { open: 0, closed: 0 };

// Whether the brand may set up dealerships in a region yet.
export function regionOpen(state, id) {
  const r = regionById(id);
  if (!r) return false;
  if (r.home) return true;
  if (state.level < r.level) return false;
  if (r.after) return dealersOf(state, r.after.region).open + dealersOf(state, r.after.region).closed >= r.after.dealers;
  return true;
}
// The share of a region's buyers the brand reaches.
export function coverage(state, id) {
  if (id === 'portside') return 1;
  return R.coverage[Math.min(R.dealersMax, dealersOf(state, id).open)];
}
export const sellingIn = (state) => REGION_IDS.filter((id) => coverage(state, id) > 0);
export const entered = (state, id) => id === 'portside' || (state.meters && !!state.meters.awareness[id]);

// People looking for a car in a region each month, and how far their money goes there.
export function regionBuyers(id, group) {
  if (id === 'portside') return (BUYERS.find((b) => b.id === group) || { portside: 0 }).portside;
  const r = regionById(id);
  return r && r.buyers ? r.buyers[group] || 0 : 0;
}
export const regionBudget = (id) => (regionById(id) || { budget: 1 }).budget;

// ---------- Dealerships ----------
export function dealerInfo(state, id) {
  const r = regionById(id);
  if (!r || r.home) return { ok: false, reason: 'invalid' };
  const d = dealersOf(state, id);
  const reopen = d.closed > 0;
  const cost = Math.round((r.dealer.cost * (reopen ? R.reopenShare : 1)) / 50) * 50;
  if (!regionOpen(state, id)) return { ok: false, reason: 'locked', cost, level: r.level };
  if (d.open >= R.dealersMax) return { ok: false, reason: 'max', cost };
  if (state.cash < cost) return { ok: false, reason: 'cash', cost, reopen };
  return { ok: true, cost, reopen };
}

export function openDealer(state, id, addNews) {
  const info = dealerInfo(state, id);
  if (!info.ok) return state;
  const d = dealersOf(state, id);
  const dealers = { ...state.regions.dealers, [id]: { open: d.open + 1, closed: Math.max(0, d.closed - (info.reopen ? 1 : 0)) } };
  let s = { ...state, cash: state.cash - info.cost, weekSpend: { ...state.weekSpend, other: state.weekSpend.other + info.cost }, regions: { ...state.regions, dealers } };
  // The first dealership in a region: people there start to hear of the brand.
  if (!s.meters.awareness[id]) {
    s = { ...s, meters: { ...s.meters, awareness: { ...s.meters.awareness, [id]: Object.fromEntries(BUYER_GROUPS.map((g) => [g, B.startAwareness])) } } };
    s = addNews(s, 'good', 'region_entered', { region: id });
  } else s = addNews(s, 'good', info.reopen ? 'dealer_reopened' : 'dealer_opened', { region: id, count: d.open + 1 });
  return s;
}

// Closing a dealership mothballs it: no upkeep, and it reopens for half price.
export function closeDealer(state, id, addNews) {
  const d = dealersOf(state, id);
  if (!d.open) return state;
  const dealers = { ...state.regions.dealers, [id]: { open: d.open - 1, closed: d.closed + 1 } };
  return addNews({ ...state, regions: { ...state.regions, dealers } }, 'info', 'dealer_closed', { region: id });
}

// Every dealership mothballed at once (the back-to-the-garage rescue).
export function mothballAll(regions) {
  return { ...regions, dealers: Object.fromEntries(Object.entries(regions.dealers).map(([id, d]) => [id, { open: 0, closed: d.open + d.closed }])) };
}

export function dealerUpkeep(state) {
  if (!state.regions) return 0;
  return AWAY.reduce((n, id) => n + dealersOf(state, id).open * regionById(id).dealer.upkeep, 0);
}

export const regionsSoldIn = (state) => REGION_IDS.filter((id) => state.regions.sold[id] > 0).length;
