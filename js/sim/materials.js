// The materials market (Level 3) and in-house bodies and chassis. Pure.
import { BALANCE as B } from '../data/balance.js';
import { MATERIALS, partMaterial, INHOUSE_PARTS } from '../data/materials.js';
import { next } from './rng.js';

const M = B.materials;
const I = B.inhouse;
const round3 = (v) => Math.round(v * 1000) / 1000;

export const newMaterials = () => ({ prices: Object.fromEntries(MATERIALS.map((m) => [m, 1])), stock: Object.fromEntries(MATERIALS.map((m) => [m, 0])), history: [], tooled: [] });

export function validateMaterials(x) {
  if (!x || !x.prices || !x.stock || !Array.isArray(x.history) || !Array.isArray(x.tooled)) return false;
  return MATERIALS.every((m) => Number.isFinite(x.prices[m]) && x.prices[m] >= M.min - 1e-9 && x.prices[m] <= M.max + 1e-9 && Number.isFinite(x.stock[m]) && x.stock[m] >= 0)
    && x.tooled.every((id) => INHOUSE_PARTS.some((p) => p.id === id));
}

export const marketOpen = (state) => state.level >= M.unlockLevel;
const priceOf = (mats, m) => (mats ? mats.prices[m] : 1);

// What a part really costs today: bought parts follow their material a little, in-house parts a lot.
export function partPriceFactor(mats, part) {
  if (!mats || !part) return 1;
  const p = priceOf(mats, partMaterial(part));
  if (part.inhouse) return 1 + I.materialShare * (p - 1);
  if (part.own) return part.cells ? 1 + 0.5 * (priceOf(mats, 'cells') - 1) : 1 + 0.35 * (priceOf(mats, 'steel') - 1);
  return 1 + M.follow * (p - 1);
}

// Material an in-house part uses per car, valued at standard prices.
export const materialNeed = (part) => (part && part.inhouse ? part.cost * I.materialShare : 0);

// ---------- The market's week ----------
export function materialsWeek(state) {
  if (!marketOpen(state)) return state;
  let rng = state.rng; let roll;
  const prices = {};
  for (const m of MATERIALS) {
    [roll, rng] = next(rng);
    const p = state.materials.prices[m];
    prices[m] = round3(Math.max(M.min, Math.min(M.max, p + M.pull * (1 - p) + (roll - 0.5) * 2 * M.drift * (m === 'carbon' || m === 'cells' ? 1.4 : 1))));
  }
  const history = [...state.materials.history, [state.week, ...MATERIALS.map((m) => prices[m])]].slice(-M.historyWeeks);
  return { ...state, rng, materials: { ...state.materials, prices, history } };
}

// ---------- Buying ahead ----------
export function buyAheadInfo(state, material) {
  if (!MATERIALS.includes(material)) return { ok: false, reason: 'invalid' };
  const cost = Math.round(M.lot * state.materials.prices[material]);
  if (!marketOpen(state)) return { ok: false, reason: 'locked', cost };
  if (state.materials.stock[material] + M.lot > M.stockMax) return { ok: false, reason: 'full', cost };
  if (state.cash < cost) return { ok: false, reason: 'cash', cost };
  return { ok: true, cost };
}
export function buyAhead(state, material) {
  const info = buyAheadInfo(state, material);
  if (!info.ok) return state;
  return { ...state, cash: state.cash - info.cost, weekSpend: { ...state.weekSpend, other: state.weekSpend.other + info.cost },
    materials: { ...state.materials, stock: { ...state.materials.stock, [material]: state.materials.stock[material] + M.lot } } };
}

// Stock bought ahead covers the material in in-house parts: the brand already paid for it, so the
// market price charged for it is refunded. `needs` is { material: value at standard prices }.
// Returns { stock, refund }.
export function drawStock(mats, needs) {
  const stock = { ...mats.stock };
  let refund = 0;
  for (const [m, need] of Object.entries(needs)) {
    const used = Math.min(stock[m] || 0, need);
    if (used <= 0) continue;
    stock[m] = Math.round((stock[m] - used) * 100) / 100;
    refund += used * mats.prices[m];
  }
  return { stock, refund: Math.round(refund) };
}

// ---------- In-house bodies and chassis ----------
export function toolingCost(part) {
  return Math.round((I.tooling[part.material] * (1 + I.qualityTooling * (part.quality - 1))) / 500) * 500;
}
export function toolInfo(state, id, inhouseOpen) {
  const part = INHOUSE_PARTS.find((p) => p.id === id);
  if (!part) return { ok: false, reason: 'invalid' };
  const cost = toolingCost(part);
  if (!inhouseOpen) return { ok: false, reason: 'locked', cost, part };
  if (state.materials.tooled.includes(id)) return { ok: false, reason: 'tooled', cost, part };
  if (state.cash < cost) return { ok: false, reason: 'cash', cost, part };
  return { ok: true, cost, part };
}
export function toolUp(state, id, inhouseOpen, addNews) {
  const info = toolInfo(state, id, inhouseOpen);
  if (!info.ok) return state;
  const s = { ...state, cash: state.cash - info.cost, weekSpend: { ...state.weekSpend, other: state.weekSpend.other + info.cost },
    materials: { ...state.materials, tooled: [...state.materials.tooled, id] } };
  return addNews(s, 'good', 'inhouse_tooled', { part: id });
}
export const isTooled = (state, id) => !!state.materials && state.materials.tooled.includes(id);
export { MATERIALS };
