// Bots that play Levels 1 and 2 through the same actions the interface sends.
//   node tests/bot.js          prints how a sensible and a careless player get on at Level 1,
//                              and how a sensible player runs a factory through Level 2
// tests/run.js imports playLevel1 and playLevel2 to keep the balance honest.
import { BALANCE as B } from '../js/data/balance.js';
import { createNewGame } from '../js/sim/state.js';
import { reduce, upgradeInfo, garageCapacity, buildCapacityPerMonth } from '../js/sim/reduce.js';
import { carStats, newDesign, cleanDesign } from '../js/sim/car.js';
import { newEngine, toolingFor } from '../js/sim/engine.js';
import { nextLineInfo, stationOptions, trainingInfo, lineCapacity, bottleneck, finishedOf, backlogOf, STATIONS } from '../js/sim/factory.js';
import { overallReputation } from '../js/sim/meters.js';
import { goalsForLevel } from '../js/sim/goals.js';
import { suggestPrice, monthlyDemand } from '../js/sim/market.js';
import { prototypeCost, testsLeft, testsCost, fixCost, FOUND, FIXED } from '../js/sim/track.js';
import { TESTS } from '../js/data/faults.js';
import { EVENTS } from '../js/data/events.js';
import { modelsFor, orderPlan } from '../js/sim/orders.js';
import { buildingInfo, buildingsUpkeep } from '../js/sim/buildings.js';
import { weekCosts } from '../js/sim/week.js';
import { unitCost } from '../js/sim/factory.js';
import { BUILDING_IDS } from '../js/data/buildings.js';
import { fileURLToPath } from 'node:url';

const act = (s, type, extra = {}) => reduce(s, { type, ...extra });

// One week for a bot: if the overdraft has run out, take a rescue first (an investor while one is
// available, otherwise back to the garage), so the calendar never stalls. Counts rescues taken.
export function botTick(s) {
  // An event waiting for a choice: bots take the last option, which is always the cautious one.
  if (s.events && s.events.open) {
    const ev = EVENTS.find((x) => x.id === s.events.open.id);
    s = act(s, 'chooseEvent', { option: ev.options[ev.options.length - 1].id });
  }
  if (s.money && s.money.rescueDue && s.cash < 0) {
    s = act(s, 'takeRescue', { id: s.money.shares < B.money.sharesMax ? 'investor' : 'garage' });
  }
  return act(s, 'tick');
}

// Special orders: a sensible player takes one whenever a car on sale meets the brief and each car
// earns something, and lets the rest go.
export function botOrders(s) {
  if (s.orders.active) return s;
  for (const o of s.orders.offers) {
    const pick = modelsFor(s, o).filter((m) => { const p = orderPlan(s, o, m); return o.price > unitCost(s, m.design) * 1.05 && p.spare >= p.need * 1.2; }).sort((a, b) => b.sold - a.sold)[0];
    if (pick) return act(s, 'acceptOrder', { id: o.id, model: pick.id });
  }
  return s;
}

// Company buildings: the cheapest next level the brand can afford while keeping a cushion, as long as
// recent profit covers every building's running cost three times over.
export function botBuildings(s, reserve) {
  const options = BUILDING_IDS.map((id) => ({ id, info: buildingInfo(s, id) })).filter((x) => x.info.next && s.level >= x.info.next.level)
    .sort((a, b) => a.info.next.cost - b.info.next.cost);
  const best = options[0];
  if (!best || s.cash < best.info.next.cost * 1.5 + reserve) return s;
  const recent = s.ledger.weeks.slice(-12);
  const profit = recent.length ? recent.reduce((n, w) => n + w.income - weekCosts(w) + (w.other || 0) + (w.buildings || 0), 0) / recent.length : 0;
  if (profit < (buildingsUpkeep(s) + best.info.next.upkeep) * 3) return s;
  return act(s, 'buyBuilding', { building: best.id });
}

// Cars a week a line should add for the special order it is building, if any.
export function orderPace(s, modelId) {
  const a = s.orders.active;
  if (!a || a.model !== modelId) return 0;
  return Math.ceil((a.count - a.delivered) / Math.max(1, a.due - s.week)) + 1;
}

// A sensible player: a tidy hatchback at the suggested price, flyers when they run out,
// tools and a helper when the orders are there, the Brand Studio after the first sale.
function sensible(s) {
  if (!s.designs.length) {
    const d = { ...newDesign('hatchback'), name: 'Finch' };
    d.parts = { ...d.parts, panels: 'bd_galv', safety: 'sf_bars', tyres: 'ty_eco' };
    s = act(s, 'saveDesign', { design: d });
  }
  const design = s.designs[0];
  const stats = carStats(design, s.level);
  const capMonth = garageCapacity(s) * B.weeksPerMonth;
  if (!s.models.length) return act(s, 'launchModel', { design, price: suggestPrice(s, stats.ratings, stats.numbers.cost, capMonth).best });
  if (s.stats.carsSold >= 1 && s.brand.focus.length < 2) s = act(s, 'setFocus', { focus: ['eco', 'reliability'] });
  const m = s.models[0];
  if (s.week % 4 === 0) s = act(s, 'setPrice', { id: m.id, price: suggestPrice(s, stats.ratings, stats.numbers.cost, capMonth).best });
  if (s.flyers.weeksLeft === 0 && s.cash >= B.flyers.cost + 300) s = act(s, 'buyFlyers');
  const demand = monthlyDemand(s, stats.ratings, m.price) / B.weeksPerMonth;
  for (const id of ['tools', 'helper']) {
    const u = upgradeInfo(s, id);
    if (!u.owned && u.ready && s.cash >= u.cost + 800 && (demand > garageCapacity(s) * 0.9 || m.queue.length >= garageCapacity(s) * 2)) s = act(s, 'buyUpgrade', { id });
  }
  return s;
}

// A careless player: the first pickup as it comes, a guessed price, no flyers, no upgrades,
// and the Brand Studio only when they finally wander in.
function careless(s) {
  if (!s.designs.length) s = act(s, 'saveDesign', { design: { ...newDesign('pickup'), name: 'Lump' } });
  const design = s.designs[0];
  const cost = carStats(design, s.level).numbers.cost;
  if (!s.models.length) return act(s, 'launchModel', { design, price: Math.round(cost * 1.3) });
  if (s.stats.carsSold >= 3 && s.brand.focus.length < 2) s = act(s, 'setFocus', { focus: ['speed', 'luxury'] });
  return s;
}

export function playLevel1(kind, seed = 1, maxWeeks = 400) {
  let s = createNewGame(seed);
  const cash = [];
  let lowest = s.cash;
  const policy = kind === 'careless' ? careless : sensible;
  while (s.level < 2 && s.week < maxWeeks) {
    s = policy(s);
    s = botTick(s);
    if (s.report) s = act(s, 'closeReport');
    lowest = Math.min(lowest, s.cash);
    if (s.week % 4 === 0) cash.push(s.cash);
  }
  return { kind, seed, weeks: s.week, reached: s.level >= 2, sold: s.stats.carsSold, cash: s.cash, lowest, cashByMonth: cash, state: s };
}

// ---------- Level 2: a sensible player with a factory ----------
// Sets up the line as soon as the money is there, points it at the car that sells, keeps the
// weekly target near what buyers want, fixes whatever the weekly report suggests, trains the
// crew, improves inspection, and later tools up an engine of their own and builds it on the line.
const RESERVE = 20000;
const START_STOCK = 36000; // enough left after buying the line to fill it with parts
// What the second car gets over the first: the parts a road tester notices.
const BETTER_PARTS = { suspension: 'su_sport', brakes: 'br_vent', tyres: 'ty_sport', gearbox: 'gb_hd', safety: 'sf_airbag' };
const OWN_ENGINE = { ...newEngine(), name: 'Sprite', cylinders: 3, size: 0.2, tune: 0.05, quality: 0.7 };

// A new car starts slowly: no more cars a week than the till can buy parts for.
const RAMP_WEEKS = 6;
function rampTarget(s, model, target) {
  const cost = carStats(model.design, s.level).numbers.cost;
  return Math.max(1, Math.min(target, Math.floor((s.cash - 12000) / (cost * B.factory.reorderWeeks * 2))));
}

function factoryPlayer(s) {
  if (s.flyers.weeksLeft === 0 && s.cash >= B.flyers.cost + 300) s = act(s, 'buyFlyers');
  s = botOrders(s);
  // Buildings wait until the line has proved itself.
  if (s.stats.carsBuiltOnLine >= B.goalLineBuilds) s = botBuildings(s, RESERVE + 40000);
  if (!s.factory.lines.length) {
    const info = nextLineInfo(s);
    if (!info.ok || s.cash < info.cost + START_STOCK) return sensible(s);
    s = act(s, 'buyLine');
    s = act(s, 'setLineModel', { line: s.factory.lines[0].id, model: s.models[0].id });
  }
  const line = s.factory.lines[0];
  // Prices: whatever earns most with what can be built.
  if (s.week % 4 === 0) {
    for (const m of s.models.filter((x) => x.onSale)) {
      const st = carStats(m.design, s.level);
      s = act(s, 'setPrice', { id: m.id, price: suggestPrice(s, st.ratings, st.numbers.cost, buildCapacityPerMonth(s, m.id)).best });
    }
  }
  // The weekly target follows demand, a little ahead when buyers are waiting and behind when cars pile up.
  const model = s.models.find((m) => m.id === line.modelId);
  const st = carStats(model.design, s.level);
  const demand = monthlyDemand(s, st.ratings, model.price) / B.weeksPerMonth;
  const stock = finishedOf(s, model.id); const waiting = backlogOf(s, model.id);
  // A special order adds its cars once the line is running and the till can pay for the parts.
  let target = Math.round(demand + (waiting > 0 ? 1 : 0) - (stock > B.factory.yardFree ? 1 : 0)) + (line.downtime === 0 && s.cash > 40000 ? orderPace(s, model.id) : 0);
  target = Math.max(1, Math.min(lineCapacity(line) + (waiting > 2 ? 1 : 0), target));
  if (s.week - model.launchedWeek < RAMP_WEEKS) target = rampTarget(s, model, target);
  target = Math.min(target, line.target + 1); // raise the pace one car at a time, so a parts order never empties the till
  s = act(s, 'setLineTarget', { line: line.id, target });
  if (line.downtime > 0) return s; // the line is being set up: wait and see what it earns
  // One improvement a week, always keeping a reserve.
  const can = (cost) => s.cash >= cost + RESERVE;
  const tip = s.factory.report ? s.factory.report.tip : null;
  if (tip && (tip.id === 'hire' || tip.id === 'upgrade')) {
    const index = STATIONS.indexOf(tip.station);
    const options = stationOptions(s, line, index);
    if (options[tip.id].ok && can(options[tip.id].cost)) return act(s, 'changeStation', { line: line.id, station: index, what: tip.id });
  }
  const training = trainingInfo(s, line);
  if (!training.max && line.training < 2 && can(training.cost)) return act(s, 'trainLine', { line: line.id });
  const inspection = stationOptions(s, line, 4);
  if (line.stations[4].level < 3 && inspection.upgrade.ok && can(inspection.upgrade.cost + 5000)) return act(s, 'changeStation', { line: line.id, station: 4, what: 'upgrade' });
  // With money in the bank: finish the training, the best inspection, and robots where the crew is biggest.
  if (!training.max && can(training.cost + 60000)) return act(s, 'trainLine', { line: line.id });
  if (inspection.upgrade.ok && can(inspection.upgrade.cost + 80000)) return act(s, 'changeStation', { line: line.id, station: 4, what: 'upgrade' });
  const crowded = line.stations.findIndex((x) => !x.robots && x.workers >= 3);
  if (crowded >= 0 && can(B.factory.robotCost + 150000)) return act(s, 'changeStation', { line: line.id, station: crowded, what: 'robots' });
  // A better car with an engine of their own, proven on the Test Track before it takes over the line:
  // every test run, every fault fixed, then the launch and whatever the magazine makes of it.
  if (s.prototype) {
    for (const f of s.prototype.faults) if (f.s === FOUND && s.cash >= fixCost(f.id) + 4000) s = act(s, 'fixFault', { fault: f.id });
    const left = testsLeft(s.prototype);
    if (left.length && s.cash >= testsCost(left) + 4000) s = act(s, 'runTests', { tests: left });
    const p = s.prototype;
    if (p.done.length === TESTS.length && p.faults.every((f) => f.s === FIXED) && s.cash >= B.factory.toolingCost + 22000) {
      s = act(s, 'launchPrototype');
      if (s.pendingReview !== null) s = act(s, 'closeReview');
      s = act(s, 'setLineTarget', { line: line.id, target: rampTarget({ ...s, cash: s.cash - B.factory.toolingCost }, s.models[s.models.length - 1], line.target) });
      return act(s, 'setLineModel', { line: line.id, model: s.models[s.models.length - 1].id });
    }
    return s;
  }
  if (s.models.length < 2) {
    const base = s.models[0].design;
    if (!s.engines.length) {
      const first = cleanDesign({ ...base, id: null, name: 'Finch S', parts: { ...base.parts, ...BETTER_PARTS } });
      if (can(toolingFor(OWN_ENGINE, s.engines).cost + prototypeCost(first, s.level) + testsCost(TESTS) + B.factory.toolingCost + 16000)) s = act(s, 'saveEngine', { engine: OWN_ENGINE });
    }
    if (s.engines.length) {
      const design = cleanDesign({ ...base, id: null, name: 'Finch S', parts: { ...base.parts, ...BETTER_PARTS, powertrain: 'own' }, ownEngine: s.engines[0] });
      const stats = carStats(design, s.level);
      s = act(s, 'buildPrototype', { design, price: suggestPrice(s, stats.ratings, stats.numbers.cost, lineCapacity(line) * B.weeksPerMonth).best });
    }
  }
  return s;
}

// Plays on from the end of Level 1 until the brand reaches Level 3 through its four goals:
// cars built on the line, a review of 7 or better, an engine of the player's own, Reputation.
export function playLevel2(seed = 1, maxWeeks = 900) {
  let s = playLevel1('sensible', seed).state;
  const start = s.week;
  const cash = [];
  let lowest = s.cash;
  let lineWeek = null; let lowestWeek = start;
  while (s.level < 3 && s.week < maxWeeks) {
    s = factoryPlayer(s);
    s = botTick(s);
    if (s.report) s = act(s, 'closeReport');
    if (lineWeek === null && s.factory.lines.length) lineWeek = s.week;
    if (s.cash < lowest) { lowest = s.cash; lowestWeek = s.week; }
    if (s.week % B.weeksPerYear === 0) cash.push(s.cash);
  }
  const reviewed = s.models.find((m) => m.review);
  return { seed, start, weeks: s.week, goalsMetWeek: s.level >= 3 ? s.week : null, lineWeek, reached: s.level >= 3, lowest, lowestWeek, cash: s.cash, cashByYear: cash, state: s,
    goalWeeks: s.goalsDone, reputation: overallReputation(s), built: s.stats.carsBuiltOnLine, sold: s.stats.carsSold,
    review: reviewed ? reviewed.review : null, hiddenFaults: reviewed ? reviewed.hiddenFaults : null };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const kind of ['sensible', 'careless']) {
    const runs = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => playLevel1(kind, seed));
    const weeks = runs.map((r) => r.weeks);
    console.log(`\n${kind}: Level 2 at week ${weeks.join(', ')}  (average ${Math.round(weeks.reduce((a, b) => a + b, 0) / weeks.length)})`);
    console.log(`  lowest cash in any run: ${Math.min(...runs.map((r) => r.lowest))}, cars sold: ${runs.map((r) => r.sold).join(', ')}`);
    console.log(`  cash by month, seed 1: ${runs[0].cashByMonth.join(' ')}`);
    const s = runs[0].state;
    console.log(`  seed 1 ends with: tools ${s.garage.tools}, helper ${s.garage.helper}, awareness ${Math.round(Object.values(s.meters.awareness.portside).reduce((a, b) => a + b, 0) / 8)}, goals ${Object.keys(s.goalsDone).join(' ')}`);
  }
  const runs2 = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => playLevel2(seed));
  const met = runs2.map((r) => r.goalsMetWeek);
  console.log(`\nfactory: Level 3 reached through all four Level 2 goals at week ${met.join(', ')}  (average ${Math.round(met.reduce((a, b) => a + b, 0) / met.length)})`);
  console.log(`  review scores: ${runs2.map((r) => (r.review ? r.review.score.toFixed(1) : 'none')).join(', ')}`);
  console.log(`  lowest cash in any run: ${Math.min(...runs2.map((r) => r.lowest))}, cars built on the line: ${runs2.map((r) => r.built).join(', ')}`);
  const r = runs2[0];
  console.log(`  seed 1: line set up in week ${r.lineWeek}; goals done in week: line_100 ${r.goalWeeks.line_100}, own_engine ${r.goalWeeks.own_engine}, reputation_40 ${r.goalWeeks.reputation_40}, review_7 ${r.goalWeeks.review_7}`);
  console.log(`  seed 1 cash at each year end: ${r.cashByYear.join(' ')}`);
  const l = r.state.factory.lines[0];
  console.log(`  seed 1 line at the end: levels ${l.stations.map((x) => x.level).join('')}, workers ${l.stations.map((x) => x.workers).join('')}, training ${l.training}, target ${l.target}, bottleneck ${STATIONS[bottleneck(l).index]}`);
}
