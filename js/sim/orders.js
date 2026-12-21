// Special orders: from Level 2, now and then a customer asks for a batch of cars that meet a brief
// (one or two ratings at a minimum, sometimes a body shape) at a set price per car, within a deadline.
// The player accepts with a car on sale that meets it; its cars then go to the order first (see
// runWeek), and a bonus and Reputation with the customer's group follow when the last one is delivered.
// Pure. Random choices come from a generator derived from the seed and the week, so orders never
// shift the random numbers the rest of the game uses.
import { BALANCE as B } from '../data/balance.js';
import { CUSTOMERS, customerById } from '../data/orders.js';
import { buyerById, BUYER_GROUPS } from '../data/buyers.js';
import { BODIES } from '../data/bodies.js';
import { RATINGS } from '../data/parts.js';
import { next, nextInt, seedFrom } from './rng.js';
import { carStats } from './car.js';
import { statsCtx } from './research.js';
import { garageCapacity } from './week.js';
import { lineCapacity } from './factory.js';
import { monthlyDemand } from './market.js';

const O = B.orders;
const BODY_IDS = BODIES.map((b) => b.id);
const round50 = (v) => Math.round(v / 50) * 50;

export const newOrders = () => ({ offers: [], active: null, seq: 0, next: null, done: 0, failed: 0 });

function validOffer(o) {
  const isInt = Number.isInteger;
  return !!o && isInt(o.id) && !!customerById(o.cust) && BUYER_GROUPS.includes(o.group)
    && Array.isArray(o.needs) && o.needs.length <= 2 && o.needs.every((n) => Array.isArray(n) && RATINGS.includes(n[0]) && Number.isFinite(n[1]))
    && (o.body === null || BODY_IDS.includes(o.body)) && isInt(o.count) && o.count > 0 && isInt(o.price) && o.price > 0
    && isInt(o.weeks) && o.weeks > 0 && isInt(o.expires) && isInt(o.bonus) && o.bonus >= 0;
}

export function validateOrders(x) {
  if (!x || !Array.isArray(x.offers) || x.offers.length > O.offersMax || !x.offers.every(validOffer)) return false;
  if (!Number.isInteger(x.seq) || !Number.isInteger(x.done) || !Number.isInteger(x.failed)) return false;
  if (x.next !== null && !Number.isInteger(x.next)) return false;
  const a = x.active;
  return a === null || (validOffer(a) && Number.isInteger(a.model) && Number.isInteger(a.delivered) && a.delivered >= 0 && a.delivered <= a.count && Number.isInteger(a.due)
    && (a.extended === undefined || typeof a.extended === 'boolean'));
}

// Cars a week one model can be built at: its production lines if it is on one, the garage if not.
export function modelPace(state, modelId) {
  const lines = state.factory.lines.filter((l) => l.modelId === modelId);
  return lines.length ? lines.reduce((n, l) => n + lineCapacity(l), 0) : garageCapacity(state);
}
// The fastest any one car can be built: the busiest production line, or the garage.
export function bestPace(state) {
  return Math.max(garageCapacity(state), ...state.factory.lines.map((l) => lineCapacity(l)));
}
// Cars a week of a model its usual buyers want at its price now.
export function buyersPace(state, model) {
  const st = carStats(model.design, statsCtx(state));
  return st.buildable ? monthlyDemand(state, st.ratings, model.price) / B.weeksPerMonth : 0;
}
// An order's cars are built on top of what the usual buyers want: { pace, buyers, spare, need, ok }, where
// need is the cars a week the order asks for and ok says the spare cars cover it.
export function orderPlan(state, order, model) {
  const left = order.count - (order.delivered || 0);
  const weeks = order.due !== undefined ? Math.max(1, order.due - state.week) : order.weeks;
  const pace = modelPace(state, model.id);
  const buyers = buyersPace(state, model);
  const spare = Math.max(0, pace - buyers);
  const need = left / weeks;
  return { pace, buyers, spare, need, weeks, ok: spare >= need };
}
export const canFinish = (state, order, model) => orderPlan(state, order, model).ok;

// Whether a model meets an order's brief: { ok, onSale, checks: [{ kind: 'rating', rating, min, value, ok } | { kind: 'body', body, ok }] }.
export function orderFit(state, order, model) {
  const st = carStats(model.design, statsCtx(state));
  const checks = order.needs.map(([rating, min]) => ({ kind: 'rating', rating, min, value: st.ratings[rating], ok: st.ratings[rating] >= min }));
  if (order.body) checks.push({ kind: 'body', body: order.body, ok: model.design.body === order.body });
  const ok = st.buildable && checks.every((c) => c.ok);
  return { ok: ok && model.onSale, fits: ok, onSale: model.onSale, checks };
}

// The models on sale that could take an order now.
export const modelsFor = (state, order) => state.models.filter((m) => m.onSale && orderFit(state, order, m).ok);

// The best rating the brand's cars reach now, among models on sale and saved designs.
function bestRating(state, rating) {
  let best = 0;
  const ctx = statsCtx(state);
  for (const d of [...state.models.filter((m) => m.onSale).map((m) => m.design), ...state.designs]) {
    const st = carStats(d, ctx);
    if (st.buildable) best = Math.max(best, st.ratings[rating]);
  }
  return best;
}

// A new offer, made with the generator `rng`. Returns [offer, rng].
export function makeOffer(state, rngIn) {
  let rng = rngIn; let roll;
  const L = state.level;
  // A customer from a group that is not already asking.
  const busy = new Set([...state.orders.offers.map((o) => o.group), ...(state.orders.active ? [state.orders.active.group] : [])]);
  const pool = CUSTOMERS.filter((c) => !busy.has(c.group));
  let index;
  [index, rng] = nextInt(rng, pool.length);
  const cust = pool[index];
  const buyer = buyerById(cust.group);
  // Sometimes a body shape, from those the brand can build now.
  const bodies = cust.bodies.filter((id) => BODIES.find((b) => b.id === id).level <= L);
  let body = null;
  [roll, rng] = next(rng);
  if (bodies.length && roll < O.bodyChance) { [index, rng] = nextInt(rng, bodies.length); body = bodies[index]; }
  // The ratings the group cares about most: one, or two from Level 3 when there is no body shape.
  [roll, rng] = next(rng);
  const ratings = L >= O.twoNeedsLevel && !body && roll < 0.5 ? buyer.likes.slice(0, 2) : buyer.likes.slice(0, 1);
  const needs = ratings.map((rating) => {
    let spread;
    [spread, rng] = nextInt(rng, O.needSpread + 1);
    const ask = O.needMin[L - 1] + spread;
    return [rating, Math.max(30, Math.min(ask, Math.round(bestRating(state, rating)) + O.needReach))];
  });
  const weeks = O.deliveryWeeks[L - 1];
  const raw = bestPace(state) * weeks * O.capacityShare;
  const clamped = Math.max(O.countMin[L - 1], Math.min(O.countMax[L - 1], raw));
  const count = clamped < 10 ? Math.round(clamped) : Math.round(clamped / 5) * 5;
  const price = round50(((buyer.budget[0] + buyer.budget[1]) / 2) * (1 + O.pricePremium[L - 1]));
  const id = state.orders.seq + 1;
  return [{ id, cust: cust.id, group: cust.group, needs, body, count, price, weeks, expires: state.week + O.offerWeeks, bonus: round50(count * price * O.bonusShare) }, rng];
}

export function acceptOrder(state, id, modelId, addNews) {
  const o = state.orders;
  const offer = o.offers.find((x) => x.id === id);
  const model = state.models.find((m) => m.id === modelId);
  if (!offer || o.active || !model || !orderFit(state, offer, model).ok) return state;
  const active = { ...offer, model: model.id, delivered: 0, due: state.week + offer.weeks };
  const s = { ...state, orders: { ...o, offers: o.offers.filter((x) => x.id !== id), active } };
  return addNews(s, 'good', 'order_accepted', { customer: offer.cust, model: model.name, count: offer.count });
}

export function declineOrder(state, id) {
  const o = state.orders;
  if (!o.offers.some((x) => x.id === id)) return state;
  return { ...state, orders: { ...o, offers: o.offers.filter((x) => x.id !== id) } };
}

// Run once a week, after the weekly step has delivered what it could: pays out a finished order,
// lets a missed one go, retires old offers, and brings in new ones.
export function ordersWeek(state, addNews) {
  if (state.level < O.level) return state;
  let s = state;
  let o = s.orders;
  const a = o.active;
  if (a && a.delivered >= a.count) {
    const reputation = { ...s.meters.reputation, [a.group]: Math.min(100, Math.round((s.meters.reputation[a.group] + O.reputation) * 100) / 100) };
    o = { ...o, active: null, done: o.done + 1 };
    s = { ...s, cash: s.cash + a.bonus, orders: o, meters: { ...s.meters, reputation } };
    s = addNews(s, 'good', 'order_done', { customer: a.cust, count: a.count, cash: a.bonus });
  } else if (a && s.week >= a.due && !a.extended && a.delivered >= a.count * O.graceShare) {
    // Nearly there: the customer waits a little longer, once.
    o = { ...o, active: { ...a, due: a.due + O.graceWeeks, extended: true } };
    s = addNews({ ...s, orders: o }, 'info', 'order_extended', { customer: a.cust, weeks: O.graceWeeks, left: a.count - a.delivered });
  } else if (a && s.week >= a.due) {
    const reputation = { ...s.meters.reputation, [a.group]: Math.max(0, Math.round((s.meters.reputation[a.group] - O.failReputation) * 100) / 100) };
    o = { ...o, active: null, failed: o.failed + 1 };
    s = { ...s, orders: o, meters: { ...s.meters, reputation } };
    s = addNews(s, 'bad', 'order_failed', { customer: a.cust, delivered: a.delivered, count: a.count });
  }
  const left = o.offers.filter((x) => x.expires > s.week);
  if (left.length !== o.offers.length) { o = { ...o, offers: left }; s = { ...s, orders: o }; }
  let rng = seedFrom((Math.imul(s.seed, 31) + Math.imul(s.week, 7919) + 0x51ed) | 0);
  if (o.next === null) {
    o = { ...o, next: s.week + O.firstAfterWeeks };
    return { ...s, orders: o };
  }
  if (s.week < o.next) return s;
  if (o.offers.length >= O.offersMax) return { ...s, orders: { ...o, next: s.week + B.weeksPerMonth } };
  let offer; let gap;
  [offer, rng] = makeOffer(s, rng);
  [gap, rng] = nextInt(rng, O.gap[1] - O.gap[0] + 1);
  s = { ...s, orders: { ...o, offers: [...o.offers, offer], seq: offer.id, next: s.week + O.gap[0] + gap } };
  return addNews(s, 'info', 'order_new', { customer: offer.cust, count: offer.count });
}
