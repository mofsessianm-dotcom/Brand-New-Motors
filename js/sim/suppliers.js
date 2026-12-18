// Suppliers: what parts really cost the brand, contracts, relationship stars and late deliveries. Pure.
import { BALANCE as B } from '../data/balance.js';
import { SUPPLIERS, supplierById } from '../data/suppliers.js';
import { SLOTS, partsForSlot } from '../data/parts.js';
import { next } from './rng.js';

const S = B.suppliers;
const round10 = (v) => Math.round(v / 10) * 10;

export const newSuppliers = () => ({});
const record = (sup, id) => (sup && sup[id]) || { spend: 0, contract: null };

export function validateSuppliers(sup) {
  if (!sup || typeof sup !== 'object') return false;
  return Object.entries(sup).every(([id, r]) => supplierById(id) && r && Number.isFinite(r.spend) && r.spend >= 0
    && (r.contract === null || (r.contract && S.contractWeeks.includes(r.contract.weeks) && Number.isInteger(r.contract.start) && Number.isInteger(r.contract.ends))));
}

export const suppliersOpen = (level) => SUPPLIERS.filter((x) => x.level <= level);

// Stars: 0 to 5, from everything ever spent with the supplier.
export function starsOf(sup, id) {
  const spend = record(sup, id).spend;
  return S.starSpend.filter((need) => spend >= need).length;
}
export const nextStarAt = (sup, id) => S.starSpend[starsOf(sup, id)] ?? null;

export function contractOf(sup, id) { return record(sup, id).contract; }

// The share taken off that supplier's parts: stars plus any contract.
export function discountOf(sup, id) {
  if (!id) return 0;
  const c = contractOf(sup, id);
  return starsOf(sup, id) * S.starDiscount + (c ? S.contractDiscount[S.contractWeeks.indexOf(c.weeks)] : 0);
}

// The chance a factory delivery from this supplier arrives on time.
export function onTimeOf(sup, id) {
  const s = supplierById(id);
  if (!s) return 1; // made in-house
  return contractOf(sup, id) ? 1 - (1 - s.onTime) / S.contractLateCut : s.onTime;
}

// Exclusive parts the brand may buy: three stars with the maker.
export function partUnlocked(sup, part) {
  return !part.exclusive || starsOf(sup, part.supplier) >= S.exclusiveStars;
}
export const exclusivePartOf = (id) => SLOTS.flatMap(partsForSlot).find((p) => p.supplier === id && p.exclusive) || null;

// ---------- Contracts ----------
export function contractInfo(state, id, weeks) {
  const s = supplierById(id);
  if (!s || state.level < Math.max(S.unlockLevel, s.level)) return { ok: false, reason: 'locked' };
  if (!S.contractWeeks.includes(weeks)) return { ok: false, reason: 'invalid' };
  if (contractOf(state.suppliers, id)) return { ok: false, reason: 'signed' };
  return { ok: true, discount: S.contractDiscount[S.contractWeeks.indexOf(weeks)], minimum: S.contractMinimum, weeks };
}

export function signContract(state, id, weeks, addNews) {
  if (!contractInfo(state, id, weeks).ok) return state;
  const r = record(state.suppliers, id);
  const s = { ...state, suppliers: { ...state.suppliers, [id]: { ...r, contract: { weeks, start: state.week, ends: state.week + weeks } } } };
  return addNews(s, 'good', 'contract_signed', { supplier: id, weeks });
}

export function cancelCost(state, id) {
  const c = contractOf(state.suppliers, id);
  return c ? round10(Math.max(0, c.ends - state.week) * S.contractMinimum * S.cancelShare) : 0;
}

export function cancelContract(state, id, addNews) {
  const c = contractOf(state.suppliers, id);
  if (!c) return state;
  const cost = cancelCost(state, id);
  if (state.cash < cost) return state;
  const s = { ...state, cash: state.cash - cost, weekSpend: { ...state.weekSpend, other: state.weekSpend.other + cost },
    suppliers: { ...state.suppliers, [id]: { ...record(state.suppliers, id), contract: null } } };
  return addNews(s, 'info', 'contract_cancelled', { supplier: id, cost });
}

// ---------- The week ----------
// Adds what was spent with each supplier, charges contract shortfalls, ends contracts that ran their
// course, and reports new stars. `spent` is { supplierId: amount } for the week.
// Returns { suppliers, shortfall, news: [[kind, key, params]] }.
export function suppliersWeek(state, spent) {
  const out = { ...state.suppliers };
  const news = [];
  let shortfall = 0;
  const ids = new Set([...Object.keys(out), ...Object.keys(spent)]);
  for (const id of ids) {
    if (!supplierById(id)) continue;
    const r = record(out, id);
    const before = starsOf(out, id);
    const amount = spent[id] || 0;
    let contract = r.contract;
    if (contract) {
      shortfall += Math.max(0, S.contractMinimum - amount);
      if (state.week >= contract.ends) { news.push(['info', 'contract_ended', { supplier: id }]); contract = null; }
    }
    out[id] = { spend: Math.round(r.spend + amount), contract };
    const after = starsOf(out, id);
    if (after > before) {
      news.push(['good', after === S.exclusiveStars && exclusivePartOf(id) ? 'supplier_exclusive' : 'supplier_star', { supplier: id, stars: after, part: exclusivePartOf(id) ? exclusivePartOf(id).id : '' }]);
    }
  }
  return { suppliers: out, shortfall: Math.round(shortfall), news };
}

// Whether a delivery to a line arrives this week. Decided by the seed, so it is the same every time.
export function deliveryOnTime(seed, week, lineId, slotIndex, chance) {
  if (chance >= 1) return true;
  const [roll] = next((seed ^ Math.imul(week + 1, 7919) ^ Math.imul(lineId + 3, 104729) ^ Math.imul(slotIndex + 5, 2654435761)) | 0);
  return roll < chance;
}
