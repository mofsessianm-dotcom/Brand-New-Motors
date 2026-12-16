// The weekly step of Level 1: orders arrive, cars are hand-built and delivered, cash moves. Pure.
import { BALANCE as B } from '../data/balance.js';
import { BUYERS } from '../data/buyers.js';
import { FOCUS_AREAS } from '../data/focus.js';
import { carStats } from './car.js';
import { verdicts } from './market.js';
import { next } from './rng.js';

const G = B.garage;

export function garageCapacity(state) {
  return state.garage.helper ? G.helperCapacity : state.garage.tools ? G.toolsCapacity : G.capacity;
}
export function weeklyFixedCosts(state) {
  return G.rent + (state.garage.helper ? G.helperWage : 0);
}
export const modelStats = (model, level) => carStats(model.design, level);

export function emptyYear() { return { sold: 0, income: 0, costs: 0, byModel: {} }; }

// How well a car fits the brand's two focus areas: 1 fits, -1 contradicts, 0 neither.
function focusFit(state, ratings) {
  if (state.brand.focus.length < 2) return 0;
  const scores = [];
  for (const id of state.brand.focus) {
    const f = FOCUS_AREAS.find((x) => x.id === id);
    if (f && f.ratings.length) scores.push(f.ratings.reduce((n, r) => n + ratings[r], 0) / f.ratings.length);
  }
  if (!scores.length) return 0;
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  return avg >= B.identity.fitAt ? 1 : avg < B.identity.misfitAt ? -1 : 0;
}

// Runs one week. `addNews` is passed in by the reducer.
export function runWeek(stateIn, addNews) {
  let s = stateIn;
  let rng = s.rng;
  const awareness = { ...s.meters.awareness, portside: { ...s.meters.awareness.portside } };
  const reputation = { ...s.meters.reputation };
  let identity = s.meters.identity;
  const week = { w: s.week, income: 0, parts: 0, fixed: 0, marketing: 0, built: 0 };
  const year = { ...s.year, byModel: { ...s.year.byModel } };
  let cash = s.cash;
  let carsSold = s.stats.carsSold;

  // Flyers lift Awareness for a few weeks.
  let flyers = s.flyers;
  if (flyers.weeksLeft > 0) {
    for (const g of Object.keys(awareness.portside)) awareness.portside[g] = Math.min(100, awareness.portside[g] + B.flyers.awarenessPerWeek);
    flyers = { weeksLeft: flyers.weeksLeft - 1 };
  }

  // Orders arrive for every model on sale.
  const cap = garageCapacity(s);
  const models = s.models.map((m) => ({ ...m, queue: [...m.queue] }));
  for (const m of models) {
    if (!m.onSale) continue;
    const st = carStats(m.design, s.level);
    if (!st.buildable) continue;
    const before = { ...s, meters: { ...s.meters, awareness, reputation } };
    for (const v of verdicts(before, st.ratings, m.price)) {
      const expected = v.perMonth / B.weeksPerMonth;
      let roll;
      [roll, rng] = next(rng);
      const orders = Math.floor(expected) + (roll < expected - Math.floor(expected) ? 1 : 0);
      for (let i = 0; i < orders && m.queue.length < cap * G.queueWeeks; i += 1) m.queue.push(v.buyer.id);
    }
  }

  // Build to order, oldest model first, as many as the garage can manage and the till can pay for.
  let slots = cap;
  let shortOfCash = false;
  while (slots > 0) {
    const m = models.filter((x) => x.queue.length).sort((a, b) => a.lastBuiltWeek - b.lastBuiltWeek)[0];
    if (!m) break;
    const st = carStats(m.design, s.level);
    const cost = st.numbers.cost;
    // The buyer pays on order, so their money helps buy the parts.
    if (cash + m.price < cost) { shortOfCash = true; break; }
    const group = m.queue.shift();
    cash += m.price - cost;
    week.income += m.price; week.parts += cost; week.built += 1;
    m.sold += 1; m.revenue += m.price; m.lastBuiltWeek = s.week;
    carsSold += 1;
    year.sold += 1; year.income += m.price; year.costs += cost;
    year.byModel[m.id] = (year.byModel[m.id] || 0) + 1;
    // Word of mouth: the buyer's group hears most, everyone hears a little.
    for (const g of Object.keys(awareness.portside)) awareness.portside[g] = Math.min(100, awareness.portside[g] + B.awareness.perSale * (g === group ? 1 : 0.35));
    reputation[group] = Math.max(0, Math.min(100, reputation[group] + ((st.ratings.reliability - B.reputation.neutral) / 50) * B.reputation.perSale + B.reputation.perSale * 0.4));
    if (st.ownEngine) reputation[group] = Math.min(100, reputation[group] + B.engine.prestigePerSale); // Prestige: made in-house
    const fit = focusFit(s, st.ratings);
    identity = Math.max(0, Math.min(100, identity + (fit > 0 ? B.identity.perFitSale : fit < 0 ? B.identity.perMisfitSale : 0)));
    slots -= 1;
  }

  // People forget, slowly.
  for (const g of Object.keys(awareness.portside)) {
    const v = awareness.portside[g];
    awareness.portside[g] = Math.round(Math.max(B.awareness.floor, v - (v - B.awareness.floor) * B.awareness.decay) * 100) / 100;
  }
  for (const g of Object.keys(reputation)) reputation[g] = Math.round(reputation[g] * 100) / 100;

  // Rent and wages.
  // Until the overdraft arrives in a later phase, the landlord waits when the till is empty.
  const due = s.models.length || s.stats.carsSold ? G.rent + (s.garage.helper ? G.helperWage : 0) : 0;
  const fixed = Math.max(0, Math.min(due, cash));
  cash -= fixed;
  week.fixed = fixed;
  week.marketing = s.weekSpend.marketing;
  week.other = s.weekSpend.other;
  year.costs += fixed + s.weekSpend.marketing + s.weekSpend.other;

  // Books: recent weeks, and months summed from them.
  const weeks = [...s.ledger.weeks, week].slice(-B.ledgerWeeks);
  let months = s.ledger.months;
  const monthIndex = Math.floor((s.week - 1) / B.weeksPerMonth);
  const cost = week.parts + week.fixed + week.marketing + week.other;
  const last = months[months.length - 1];
  months = last && last.m === monthIndex
    ? [...months.slice(0, -1), { m: monthIndex, income: last.income + week.income, costs: last.costs + cost, built: last.built + week.built }]
    : [...months, { m: monthIndex, income: week.income, costs: cost, built: week.built }].slice(-B.ledgerMonths);

  s = {
    ...s, rng, cash: Math.round(cash), models, flyers, year,
    stats: { ...s.stats, carsSold },
    meters: { identity: Math.round(identity * 100) / 100, awareness, reputation },
    ledger: { weeks, months },
    weekSpend: { marketing: 0, other: 0 },
  };
  if (shortOfCash && !stateIn.cashWarned) s = addNews({ ...s, cashWarned: true }, 'bad', 'short_of_cash');
  else if (!shortOfCash && stateIn.cashWarned) s = { ...s, cashWarned: false };
  if (stateIn.stats.carsSold === 0 && carsSold > 0) s = addNews(s, 'good', 'first_sale', { model: models.find((m) => m.sold > 0).name });
  return s;
}
