// The weekly step: orders arrive, cars are hand-built in the garage or built on a factory line,
// cars are delivered, cash moves. Pure.
import { BALANCE as B } from '../data/balance.js';
import { BUYERS } from '../data/buyers.js';
import { FOCUS_AREAS } from '../data/focus.js';
import { carStats } from './car.js';
import { verdicts } from './market.js';
import { next } from './rng.js';
import { buzzFactor } from './track.js';
import { investorCut } from './money.js';
import { copyFactory, produce, takeFinished, addWarranty, warrantyMonth, autoReorder, suggestion, totalFinished, factoryWeeklyCost, slotCosts, slotSuppliers, slotNeeds } from './factory.js';
import { suppliersWeek } from './suppliers.js';
import { drawStock } from './materials.js';
import { loanWeek } from './events.js';
import { teamWeeklyCost, rulePenalties } from './level4.js';
import { staffWeeklyCost } from './staff.js';
import { sellingIn, orderKey, parseOrder, dealerUpkeep, REGION_IDS } from './regions.js';
import { statsCtx } from './research.js';
import { buildingsUpkeep } from './buildings.js';

const G = B.garage;
const F = B.factory;

export function garageCapacity(state) {
  return state.garage.helper ? G.helperCapacity : state.garage.tools ? G.toolsCapacity : G.capacity;
}
export function weeklyFixedCosts(state) {
  return G.rent + (state.garage.helper ? G.helperWage : 0);
}
export const modelStats = (model, level) => carStats(model.design, level);

export function emptyYear() { return { sold: 0, income: 0, costs: 0, byModel: {} }; }

// Everything a week in the books cost.
export const weekCosts = (w) => w.parts + w.fixed + w.marketing + (w.other || 0) + (w.warranty || 0) + (w.investors || 0) + (w.buildings || 0);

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
  const awareness = Object.fromEntries(Object.entries(s.meters.awareness).map(([id, groups]) => [id, { ...groups }]));
  const soldIn = { ...s.regions.sold };
  const reputation = { ...s.meters.reputation };
  let identity = s.meters.identity;
  const week = { w: s.week, income: 0, parts: 0, fixed: 0, marketing: 0, built: 0 };
  const year = { ...s.year, byModel: { ...s.year.byModel } };
  let cash = s.cash;
  let carsSold = s.stats.carsSold;
  // The factory, if there is one. Models pointed at by a line are built there and sold from stock.
  const hasFactory = s.factory.lines.length > 0 || Object.keys(s.factory.finished).length > 0;
  const fac = hasFactory ? copyFactory(s.factory) : s.factory;
  const onLine = new Set(fac.lines.map((l) => l.modelId));
  const news = [];
  const supSpend = {}; // what each supplier is paid this week (and 'mat:<material>' for in-house parts)
  let inhouseSold = false;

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
    const st = carStats(m.design, statsCtx(s));
    if (!st.buildable) continue;
    const before = { ...s, meters: { ...s.meters, awareness, reputation } };
    const buzz = buzzFactor(m, s.week); // a fresh review brings buyers in, or keeps them away, for a while
    // Every region the brand sells in: Portside, and wherever it has dealerships. Each region's orders
    // are taken in turn, so a full waiting list never shuts out the regions further down the list.
    const byRegion = [];
    for (const region of sellingIn(before)) {
      const keys = [];
      for (const v of verdicts(before, st.ratings, m.price, region)) {
        const expected = (v.perMonth / B.weeksPerMonth) * buzz;
        let roll;
        [roll, rng] = next(rng);
        const orders = Math.floor(expected) + (roll < expected - Math.floor(expected) ? 1 : 0);
        for (let i = 0; i < orders; i += 1) keys.push(orderKey(v.buyer.id, region));
      }
      byRegion.push(keys);
    }
    const turns = [];
    for (let i = 0; byRegion.some((list) => i < list.length); i += 1) for (const list of byRegion) if (i < list.length) turns.push(list[i]);
    if (onLine.has(m.id)) {
      const waiting = fac.backlog[m.id] || (fac.backlog[m.id] = []);
      for (const key of turns) { if (waiting.length >= F.backlogMax) break; waiting.push([key, s.week]); }
    } else for (const key of turns) { if (m.queue.length >= cap * G.queueWeeks) break; m.queue.push(key); }
  }

  // What every sale does, however the car was built: money in, word of mouth, Reputation, Identity.
  // A special order's cars sell at the order's price instead of the sticker price.
  const sale = (m, order, st, fromLine, price = m.price) => {
    const { group, region } = parseOrder(order);
    soldIn[region] = (soldIn[region] || 0) + 1;
    const area = awareness[region] || awareness.portside;
    week.income += price;
    m.sold += 1; m.revenue += price;
    carsSold += 1;
    year.sold += 1; year.income += price;
    year.byModel[m.id] = (year.byModel[m.id] || 0) + 1;
    // Word of mouth: the buyer's group hears most, everyone hears a little.
    for (const g of Object.keys(area)) area[g] = Math.min(100, area[g] + (fromLine ? F.awarenessPerSale : B.awareness.perSale) * (g === group ? 1 : 0.35));
    if (fromLine) {
      // A factory car: each sale counts for less than a hand-built one, but every group hears a share of it.
      const gain = ((st.ratings.reliability - B.reputation.neutral) / 50 + 0.4) * F.reputationPerSale + (st.ownEngine ? F.prestigePerSale : 0) + (st.inhouse ? F.prestigePerSale : 0);
      for (const g of Object.keys(reputation)) reputation[g] = Math.max(0, Math.min(100, reputation[g] + gain * (g === group ? 1 : F.reputationSpread)));
    } else {
      reputation[group] = Math.max(0, Math.min(100, reputation[group] + ((st.ratings.reliability - B.reputation.neutral) / 50) * B.reputation.perSale + B.reputation.perSale * 0.4));
      if (st.ownEngine) reputation[group] = Math.min(100, reputation[group] + B.engine.prestigePerSale); // Prestige: made in-house
      if (st.inhouse) reputation[group] = Math.min(100, reputation[group] + B.inhouse.prestigePerSale);
    }
    if (st.inhouse) inhouseSold = true;
    const fit = focusFit(s, st.ratings);
    identity = Math.max(0, Math.min(100, identity + (fit > 0 ? B.identity.perFitSale : fit < 0 ? B.identity.perMisfitSale : 0)));
  };

  // A special order in progress: its model's cars go to the order first, at the order's price.
  const order = s.orders && s.orders.active ? { ...s.orders.active } : null;
  const orderModel = order ? models.find((x) => x.id === order.model && x.onSale) : null;

  // The factory builds, then finished cars go to the buyers who have waited longest.
  let builtOnLine = 0; let ownEngineBuilt = false;
  const facWeek = { sold: 0, lost: 0 };
  if (hasFactory) {
    const made = produce(fac, models, statsCtx(s), s.week, { seed: s.seed, suppliers: s.suppliers });
    builtOnLine = made.built; ownEngineBuilt = made.ownEngine;
    week.built += made.built;
    for (const stop of made.stopped) news.push(['bad', 'line_stopped', stop]);
    if (made.late.length) news.push(['info', 'delivery_late', made.late[0]]);
    for (const m of models) {
      if (!fac.finished[m.id]) continue;
      const waiting = fac.backlog[m.id] || [];
      const st = carStats(m.design, statsCtx(s));
      while (fac.finished[m.id] && (waiting.length || m.queue.length)) {
        const group = waiting.length ? waiting.shift()[0] : m.queue.shift();
        addWarranty(fac, takeFinished(fac, m.id), st.numbers.cost);
        cash += m.price;
        sale(m, group, st, true);
        facWeek.sold += 1;
      }
      // A special order takes the cars left over once the waiting buyers are served, so it never keeps them waiting.
      while (m === orderModel && fac.finished[m.id] && order.delivered < order.count) {
        addWarranty(fac, takeFinished(fac, m.id), st.numbers.cost);
        cash += order.price;
        sale(m, order.group, st, true, order.price);
        order.delivered += 1;
        facWeek.sold += 1;
      }
    }
    // Buyers who have waited too long give up, and think a little less of the brand.
    for (const id of Object.keys(fac.backlog)) {
      const keep = fac.backlog[id].filter((o) => {
        if (s.week - o[1] < F.backlogWeeks) return true;
        const lostGroup = parseOrder(o[0]).group;
        reputation[lostGroup] = Math.max(0, reputation[lostGroup] - F.lostOrderReputation);
        facWeek.lost += 1;
        return false;
      });
      if (keep.length) fac.backlog[id] = keep; else delete fac.backlog[id];
    }
  }

  // Build to order, oldest model first, as many as the garage can manage and the till can pay for.
  let slots = cap;
  let shortOfCash = false;
  while (slots > 0) {
    const m = models.filter((x) => x.queue.length && !onLine.has(x.id)).sort((a, b) => a.lastBuiltWeek - b.lastBuiltWeek)[0];
    if (!m) break;
    const st = carStats(m.design, statsCtx(s));
    // Parts are bought at the brand's own prices, after any supplier discounts.
    const slotPrices = slotCosts(m.design, statsCtx(s), s.suppliers, s.materials);
    const cost = slotPrices.reduce((a, b) => a + b, 0);
    // The buyer pays on order, so their money helps buy the parts. A car that sells for more than
    // it costs is always built, even from an overdraft.
    if (cash + m.price < cost && m.price < cost) { shortOfCash = true; break; }
    const group = m.queue.shift();
    cash += m.price - cost;
    week.parts += cost; week.built += 1;
    m.lastBuiltWeek = s.week;
    slotSuppliers(m.design).forEach((id, i) => { if (id) supSpend[id] = (supSpend[id] || 0) + slotPrices[i]; });
    slotNeeds(m.design).forEach((n) => { if (n) supSpend[`mat:${n.material}`] = (supSpend[`mat:${n.material}`] || 0) + n.need; });
    year.costs += cost;
    sale(m, group, st, false);
    slots -= 1;
  }

  // A special order built in the garage takes whatever time is left once the waiting buyers' cars are done.
  if (orderModel && !onLine.has(orderModel.id) && !shortOfCash) {
    const m = orderModel;
    const st = carStats(m.design, statsCtx(s));
    const slotPrices = slotCosts(m.design, statsCtx(s), s.suppliers, s.materials);
    const cost = slotPrices.reduce((a, b) => a + b, 0);
    while (slots > 0 && order.delivered < order.count && (cash + order.price >= cost || order.price >= cost)) {
      cash += order.price - cost;
      week.parts += cost; week.built += 1;
      m.lastBuiltWeek = s.week;
      slotSuppliers(m.design).forEach((id, i) => { if (id) supSpend[id] = (supSpend[id] || 0) + slotPrices[i]; });
      slotNeeds(m.design).forEach((n) => { if (n) supSpend[`mat:${n.material}`] = (supSpend[`mat:${n.material}`] || 0) + n.need; });
      year.costs += cost;
      sale(m, order.group, st, false, order.price);
      order.delivered += 1;
      slots -= 1;
    }
  }

  // People forget, slowly.
  for (const area of Object.values(awareness)) {
    for (const g of Object.keys(area)) {
      const v = area[g];
      area[g] = Math.round(Math.max(B.awareness.floor, v - (v - B.awareness.floor) * B.awareness.decay) * 100) / 100;
    }
  }
  for (const g of Object.keys(reputation)) reputation[g] = Math.round(reputation[g] * 100) / 100;

  // Rent and wages.
  // Bills are paid in full. If that takes cash below zero, the overdraft begins.
  const due = s.models.length || s.stats.carsSold ? G.rent + (s.garage.helper ? G.helperWage : 0) : 0;
  // Staff wages, dealership upkeep and the loan repayment are paid with the rent.
  // The racing team's budget, and fines from the standards board, go in with them too.
  const loan = loanWeek(s.money);
  const rules = rulePenalties(s);
  if (rules.reputation) for (const g of Object.keys(reputation)) reputation[g] = Math.max(0, Math.round((reputation[g] - rules.reputation) * 100) / 100);
  const fixed = due + staffWeeklyCost(s) + dealerUpkeep(s) + loan.paid + teamWeeklyCost(s) + rules.fine;
  cash -= fixed;
  week.fixed = fixed;
  // Company buildings' running costs, kept as their own line in the books.
  const upkeep = buildingsUpkeep(s);
  if (upkeep) { cash -= upkeep; week.buildings = upkeep; year.costs += upkeep; }
  week.marketing = s.weekSpend.marketing;
  week.other = s.weekSpend.other;
  year.costs += fixed + s.weekSpend.marketing + s.weekSpend.other;

  // The factory's own bills: wages, the lease, robot upkeep, storing unsold cars, warranty repairs
  // and next week's parts. Paid in full, like the rent.
  if (hasFactory) {
    const stock = Math.round(totalFinished(fac));
    const storage = Math.max(0, stock - F.yardFree) * F.storageCost;
    const running = factoryWeeklyCost({ factory: fac }) + storage;
    let warranty = 0;
    if (s.week % B.weeksPerMonth === 0) {
      const month = warrantyMonth(fac);
      warranty = month.cost;
      if (month.exact > 0) for (const g of Object.keys(reputation)) reputation[g] = Math.max(0, Math.round((reputation[g] - month.exact * F.claimReputation) * 100) / 100);
      if (month.claims >= 1) news.push(['bad', 'warranty_claims', { count: month.claims, cost: month.cost }]);
      else if (warranty === 0 && carsSold > 0 && s.stats.carsBuiltOnLine > 0 && (s.week / B.weeksPerMonth) % F.cleanNewsEveryMonths === 0) news.push(['good', 'warranty_clean', {}]);
    }
    const due = running + warranty;
    const paid = due;
    cash -= paid;
    const parts = autoReorder(fac, models, statsCtx(s), cash, s.suppliers, supSpend, s.materials) + (s.weekSpend.parts || 0);
    cash -= parts - (s.weekSpend.parts || 0);
    const paidWarranty = Math.max(0, paid - running);
    week.fixed += paid - paidWarranty; week.parts += parts;
    if (paidWarranty) week.warranty = paidWarranty;
    year.costs += paid + parts;
    const waitingNow = Object.values(fac.backlog).reduce((n, list) => n + list.length, 0);
    const report = { w: s.week, built: builtOnLine, sold: facWeek.sold, lost: facWeek.lost, stock, backlog: waitingNow, storage, warranty: paidWarranty };
    report.tip = suggestion(fac, models, report);
    fac.report = report;
  }

  // Suppliers: what each was paid this week counts toward its stars, and contracts expect a minimum.
  for (const [id, v] of Object.entries(s.weekSpend.sup || {})) supSpend[id] = (supSpend[id] || 0) + v;
  const supWeek = suppliersWeek(s, supSpend);
  // Materials bought ahead cover what in-house parts used this week: that much is refunded.
  let materials = s.materials;
  if (materials) {
    const needs = {};
    for (const [k, v] of Object.entries(supSpend)) if (k.startsWith('mat:')) needs[k.slice(4)] = v;
    const drawn = drawStock(materials, needs);
    if (drawn.refund) { cash += drawn.refund; week.parts -= drawn.refund; year.costs -= drawn.refund; }
    materials = { ...materials, stock: drawn.stock };
  }
  if (supWeek.shortfall) { cash -= supWeek.shortfall; week.parts += supWeek.shortfall; year.costs += supWeek.shortfall; }
  news.push(...supWeek.news);

  // Investors take their share of a profitable week.
  const cut = investorCut(s, week.income - week.parts - week.fixed - week.marketing - (week.other || 0) - (week.warranty || 0) - (week.buildings || 0));
  if (cut) { cash -= cut; week.investors = cut; year.costs += cut; }

  // Books: recent weeks, and months summed from them.
  const weeks = [...s.ledger.weeks, week].slice(-B.ledgerWeeks);
  let months = s.ledger.months;
  const monthIndex = Math.floor((s.week - 1) / B.weeksPerMonth);
  const cost = weekCosts(week);
  const last = months[months.length - 1];
  months = last && last.m === monthIndex
    ? [...months.slice(0, -1), { m: monthIndex, income: last.income + week.income, costs: last.costs + cost, built: last.built + week.built }]
    : [...months, { m: monthIndex, income: week.income, costs: cost, built: week.built }].slice(-B.ledgerMonths);

  s = {
    ...s, rng, cash: Math.round(cash), models, flyers, year, suppliers: supWeek.suppliers, materials, money: loan.money,
    regions: { ...s.regions, sold: soldIn },
    stats: {
      ...s.stats, carsSold, carsBuiltOnLine: s.stats.carsBuiltOnLine + builtOnLine,
      carsSoldHighlands: soldIn.highlands || 0,
      regionsSoldIn: REGION_IDS.filter((id) => soldIn[id] > 0).length,
      modelsOnSale: Math.max(s.stats.modelsOnSale, models.filter((m) => m.onSale).length),
    },
    flags: { ...s.flags, ownEngineFitted: s.flags.ownEngineFitted || ownEngineBuilt, inHouseBodyOrChassis: s.flags.inHouseBodyOrChassis || inhouseSold },
    ...(order ? { orders: { ...s.orders, active: order } } : {}),
    factory: fac,
    meters: { identity: Math.round(identity * 100) / 100, awareness, reputation },
    ledger: { weeks, months },
    weekSpend: { marketing: 0, other: 0 },
  };
  if (shortOfCash && !stateIn.cashWarned) s = addNews({ ...s, cashWarned: true }, 'bad', 'short_of_cash');
  else if (!shortOfCash && stateIn.cashWarned) s = { ...s, cashWarned: false };
  for (const [kind, key, params] of news) s = addNews(s, kind, key, params);
  if (stateIn.stats.carsSold === 0 && carsSold > 0) s = addNews(s, 'good', 'first_sale', { model: models.find((m) => m.sold > 0).name });
  return s;
}
