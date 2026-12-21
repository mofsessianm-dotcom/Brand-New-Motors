// A bot that plays from Level 3 to the Legend through the same actions the interface sends,
// the way a sensible player would: it prices by the suggestion, keeps its lines busy, researches,
// hires, opens dealerships, advertises honestly, and designs new cars for each goal, proving them
// on the Test Track before they go on sale.
//   node tests/bot-late.js     prints how long each level takes
// tests/run.js imports playToLegend to check the whole game can be finished.
import { BALANCE as B } from '../js/data/balance.js';
import { reduce, buildCapacityPerMonth, modelsMax, modelsOnSale } from '../js/sim/reduce.js';
import { carStats, newDesign, cleanDesign, availableParts, partOf } from '../js/sim/car.js';
import { SLOTS, partsForSlot, RATINGS } from '../js/data/parts.js';
import { BUYERS } from '../js/data/buyers.js';
import { newEngine } from '../js/sim/engine.js';
import { statsCtx } from '../js/sim/research.js';
import { suggestPrice, monthlyDemand, verdicts } from '../js/sim/market.js';
import { unitCost, lineCapacity, finishedOf, backlogOf, stationOptions, trainingInfo, nextLineInfo, STATIONS } from '../js/sim/factory.js';
import { partUnlocked } from '../js/sim/suppliers.js';
import { isTooled, toolInfo } from '../js/sim/materials.js';
import { inhouseId } from '../js/data/materials.js';
import { testsLeft, testsCost, fixCost, FOUND, FIXED } from '../js/sim/track.js';
import { TESTS } from '../js/data/faults.js';
import { projectInfo } from '../js/sim/research.js';
import { teamOptions, starInfo } from '../js/sim/staff.js';
import { dealerInfo } from '../js/sim/regions.js';
import { adInfo, adPreview } from '../js/sim/marketing.js';
import { teamInfo, teamPace, showInfo } from '../js/sim/level4.js';
import { carScore } from '../js/sim/track.js';
import { brandValue } from '../js/sim/money.js';
import { overallReputation } from '../js/sim/meters.js';
import { botTick, playLevel2, botOrders, botBuildings, orderPace } from './bot.js';
import { fileURLToPath } from 'node:url';

const act = (s, type, extra = {}) => reduce(s, { type, ...extra });
const ctx = (s) => statsCtx(s);

// ---------- Designing ----------
// Every part a design may use now: unlocked by level, exclusives with three stars, in-house once tooled.
function partsFor(s, slot) {
  return partsForSlot(slot).filter((p) => !p.fixed && p.level <= s.level && (!p.exclusive || partUnlocked(s.suppliers, p)) && (!p.inhouse || isTooled(s, p.id)));
}
// Greedy search: swap one part at a time for whatever scores best, a few passes. `keep` fixes slots.
function optimise(s, start, score, keep = []) {
  let d = cleanDesign(start);
  let best = score(d);
  for (let pass = 0; pass < 3; pass += 1) {
    let changed = false;
    for (const slot of SLOTS) {
      if (keep.includes(slot)) continue;
      for (const p of partsFor(s, slot)) {
        if (d.parts[slot] === p.id) continue;
        const t = cleanDesign({ ...d, parts: { ...d.parts, [slot]: p.id } });
        const v = score(t);
        if (v > best + 1e-6) { best = v; d = t; changed = true; }
      }
    }
    if (!changed) break;
  }
  return { design: d, score: best };
}
// Monthly profit at a sensible markup, for the regions the brand sells in.
const broken = (st) => -1e6 * st.warnings.filter((w) => w.severe).length;
const profitScore = (s, cap) => (d) => {
  const st = carStats(d, ctx(s));
  if (!st.buildable) return broken(st);
  const cost = unitCost(s, d);
  const price = Math.round((cost * 1.3) / 50) * 50;
  return (price - cost) * Math.min(cap, monthlyDemand(s, st.ratings, price)) + carScore(st.ratings) * 200;
};
// Buyers in Sunreach at a small markup: the cheapest car that people there still want.
const cheapScore = (s) => (d) => {
  const st = carStats(d, ctx(s));
  if (!st.buildable) return broken(st);
  const cost = unitCost(s, d);
  const price = Math.round((cost * 1.15) / 50) * 50;
  return verdicts(s, st.ratings, price, 'sunreach').reduce((n, v) => n + v.perMonth, 0) * (price - cost) - cost / 50;
};
const raceScore = (s) => (d) => {
  const st = carStats(d, ctx(s));
  if (!st.buildable) return broken(st);
  const r = st.ratings;
  return 0.5 * r.performance + 0.3 * r.handling + 0.2 * r.reliability - unitCost(s, d) / 4000;
};
const reviewScore = (s) => (d) => {
  const st = carStats(d, ctx(s));
  if (!st.buildable) return broken(st);
  return carScore(st.ratings) * 100 - unitCost(s, d) / 400;
};
function bestBody(s, bodies, score) {
  let top = null;
  for (const body of bodies) {
    const r = optimise(s, { ...newDesign(body), name: '' }, score);
    if (!top || r.score > top.score) top = r;
  }
  return top;
}

// ---------- A player who reaches the Legend ----------
const RESERVE = 60000;
export function latePlayer(s, mem) {
  const can = (cost, extra = 0) => s.cash >= cost + RESERVE + extra;
  const onSale = () => s.models.filter((m) => m.onSale);
  s = botOrders(s);
  s = botBuildings(s, RESERVE + 100000);

  // Prices once a month: whatever earns most with what can be built.
  if (s.week % 4 === 0) {
    for (const m of onSale()) {
      if (m.id === mem.budget) continue; // the Sunreach car stays cheap on purpose
      const st = carStats(m.design, ctx(s));
      s = act(s, 'setPrice', { id: m.id, price: suggestPrice(s, st.ratings, unitCost(s, m.design), buildCapacityPerMonth(s, m.id)).best });
    }
  }

  // Every line: target follows demand, one car a week at a time; fix whatever the report suggests.
  for (const line of s.factory.lines) {
    const model = s.models.find((m) => m.id === line.modelId);
    if (!model) continue;
    const st = carStats(model.design, ctx(s));
    const demand = monthlyDemand(s, st.ratings, model.price) / B.weeksPerMonth;
    const stock = finishedOf(s, model.id); const waiting = backlogOf(s, model.id);
    let target = Math.round(demand + (waiting > 0 ? 1 : 0) - (stock > B.factory.yardFree ? 1 : 0)) + orderPace(s, model.id);
    target = Math.max(1, Math.min(lineCapacity(line) + (waiting > 2 ? 1 : 0), target, line.target + (orderPace(s, model.id) ? 4 : 1)));
    if (target !== line.target) s = act(s, 'setLineTarget', { line: line.id, target });
    const tip = s.factory.report ? s.factory.report.tip : null;
    if (tip && tip.line === s.factory.lines.indexOf(line) + 1 && (tip.id === 'hire' || tip.id === 'upgrade')) {
      const index = STATIONS.indexOf(tip.station);
      const options = stationOptions(s, line, index);
      if (options && options[tip.id].ok && can(options[tip.id].cost)) s = act(s, 'changeStation', { line: line.id, station: index, what: tip.id });
    }
    const training = trainingInfo(s, line);
    if (!training.max && can(training.cost, 100000)) s = act(s, 'trainLine', { line: line.id });
  }

  // Research, in a sensible order, one project at a time.
  if (!s.research.project) {
    const order = ['chassis', 'chassis', 'chassis', 'electric', 'electric', 'safety', 'design', 'comfort', 'manufacturing', 'engines', 'electric', 'safety', 'design', 'comfort', 'chassis', 'manufacturing', 'engines', 'safety', 'design', 'comfort'];
    for (const b of order) {
      const info = projectInfo(s, b);
      if (info.ok && can(info.cost)) { s = act(s, 'startResearch', { branch: b }); break; }
    }
  }

  // Staff: a couple in every team, then the stars.
  if (s.cash > 300000) {
    for (const team of ['design', 'engineering', 'factory', 'marketing']) {
      const o = teamOptions(s, team);
      if (s.staff.teams[team].size < (s.level >= 4 ? 4 : 2) && o.hire.ok && can(o.hire.cost, 200000)) s = act(s, 'changeTeam', { team, what: 'hire' });
    }
  }
  for (const star of s.level >= 4 ? ['reyes', 'calloway', 'marchetti'] : ['calloway', 'marchetti', 'kettering']) {
    if (s.staff.stars.includes(star)) continue;
    if (s.staff.stars.length >= 3 && star === 'reyes' && s.staff.stars.includes('kettering')) s = act(s, 'letStarGo', { star: 'kettering' });
    if (starInfo(s, star).ok && can(starInfo(s, star).star.fee, 150000)) s = act(s, 'hireStar', { star });
  }

  // Dealerships: the Highlands at Level 3; Metro Bay and Sunreach at Level 4.
  const want = s.level >= 4 ? { highlands: 3, metro_bay: 3, sunreach: 3 } : { highlands: 3 };
  for (const [region, n] of Object.entries(want)) {
    const d = s.regions.dealers[region];
    const info = dealerInfo(s, region);
    if (d.open < n && info.ok && can(info.cost, 40000)) s = act(s, 'openDealer', { region });
  }

  // Honest ads: the best car's real strength, to the group that cares most, in a region that needs it.
  if (onSale().length && s.marketing.campaigns.length < 2) {
    const m = onSale().slice().sort((a, b) => b.sold - a.sold)[0];
    const r = carStats(m.design, ctx(s)).ratings;
    const best = RATINGS.slice().sort((a, b) => r[b] - r[a])[0];
    const group = (BUYERS.find((b) => b.likes[0] === best) || BUYERS.find((b) => b.likes.includes(best)) || BUYERS[0]).id;
    const region = s.regions.dealers.highlands.open && s.stats.carsSoldHighlands < 500 ? 'highlands' : s.regions.dealers.metro_bay.open ? 'metro_bay' : 'portside';
    for (const channel of ['magazines', 'radio', 'billboards']) {
      const ad = { channel, model: m.id, group: region === 'highlands' ? 'adventurers' : group, message: best, tone: 'honest', region };
      if (adPreview(s, ad).honesty !== 'overclaim' && adInfo(s, ad).ok && can(adInfo(s, ad).cost, 80000)) { s = act(s, 'launchAd', { ad }); break; }
    }
  }

  // Level 4: more lines, the racing team and the auto show.
  if (s.level >= 4) {
    const next = nextLineInfo(s);
    if (next.ok && can(next.cost, 200000)) {
      s = act(s, 'buyLine');
      const free = s.factory.lines.find((l) => l.modelId === null);
      const pick = onSale().filter((m) => !s.factory.lines.some((l) => l.modelId === m.id)).sort((a, b) => b.sold - a.sold)[0];
      if (free && pick) s = act(s, 'setLineModel', { line: free.id, model: pick.id });
    }
    if (mem.race && !s.level4.team && s.models.some((m) => m.id === mem.race && m.onSale) && teamInfo(s, mem.race, 2).ok && can(B.motorsport.entry, 100000)) s = act(s, 'enterTeam', { model: mem.race, budget: 2 });
    if (s.level4.team && s.level4.team.model !== mem.race && mem.race && s.models.some((m) => m.id === mem.race && m.onSale)) {
      s = act(s, 'leaveTeam');
    }
    const showCar = onSale().slice().sort((a, b) => (b.review ? b.review.score : 0) - (a.review ? a.review.score : 0))[0];
    if (showCar && showInfo(s, showCar.id, 'large').ok && can(B.autoShow.stands.large, 100000)) s = act(s, 'bookShow', { model: showCar.id, stand: 'large' });
  }

  // New cars, one project at a time through the Test Track.
  s = projects(s, mem, can);
  return s;
}

// What to design next, and seeing each one through the Test Track to a launch.
function projects(s, mem, can) {
  // A prototype on the track: run every test, fix every fault, then launch.
  if (s.prototype) {
    for (const f of s.prototype.faults) if (f.s === FOUND && s.cash >= fixCost(f.id) + 20000) s = act(s, 'fixFault', { fault: f.id });
    const left = testsLeft(s.prototype);
    if (left.length && s.cash >= testsCost(left) + 20000) s = act(s, 'runTests', { tests: left });
    const p = s.prototype;
    if (p.done.length === TESTS.length && p.faults.every((f) => f.s === FIXED)) {
      // Make room if the showroom is full: the oldest, weakest seller goes.
      if (modelsOnSale(s) >= modelsMax(s)) {
        const drop = s.models.filter((m) => m.onSale && m.id !== mem.race && m.id !== mem.budget && !s.factory.lines.some((l) => l.modelId === m.id)).sort((a, b) => a.sold - b.sold)[0];
        if (drop) s = act(s, 'setOnSale', { id: drop.id, onSale: false });
      }
      const before = s.models.length;
      s = act(s, 'launchPrototype');
      if (s.pendingReview !== null) s = act(s, 'closeReview');
      if (s.models.length > before) {
        const m = s.models[s.models.length - 1];
        mem[mem.building] = m.id;
        // A new best seller goes on the line that builds the weakest car.
        if (mem.building !== 'race' && s.factory.lines.length) {
          const line = s.factory.lines.slice().sort((a, b) => (s.models.find((x) => x.id === a.modelId) || { sold: 0 }).sold - (s.models.find((x) => x.id === b.modelId) || { sold: 0 }).sold)[0];
          const old = s.models.find((x) => x.id === line.modelId);
          if (!old || mem.building === 'rugged' || mem.building === 'mainstream') s = act(s, 'setLineModel', { line: line.id, model: m.id });
        }
        mem.building = null;
      }
    }
    return s;
  }
  if (!can(40000, 40000)) return s;
  const cap = 40;
  // 1. A rugged car for the Highlands (Level 3, once there is a dealership there).
  if (!mem.rugged && s.regions.dealers.highlands.open) {
    const r = bestBody(s, ['suv', 'pickup'], profitScore(s, cap));
    return start(s, mem, 'rugged', { ...r.design, name: 'Ridgeway' }, can);
  }
  // 2. An in-house chassis, on a variant of the best seller (Level 3, once researched).
  if (!mem.inhouse && statsCtx(s).bonus.inhouse) {
    const id = inhouseId('chassis', 'steel', 1);
    if (!isTooled(s, id)) {
      const info = toolInfo(s, id, true);
      if (info.ok && can(info.cost)) s = act(s, 'toolUp', { part: id });
      return s;
    }
    const base = s.models.filter((m) => m.onSale).sort((a, b) => b.sold - a.sold)[0];
    if (base) return start(s, mem, 'inhouse', { ...base.design, id: null, name: `${base.name} Mk2`.slice(0, 16), parts: { ...base.design.parts, chassis: id } }, can);
  }
  // 3. A third model for the showroom if there are still only two.
  if (!mem.third && s.models.filter((m) => m.onSale).length < 3) {
    const r = bestBody(s, ['sedan', 'hatchback', 'city'], profitScore(s, cap));
    return start(s, mem, 'third', { ...r.design, name: 'Meridian' }, can);
  }
  // 4. Level 4: a hybrid or electric car good enough for an 8.
  if (s.level >= 4 && !mem.eco && (statsCtx(s).bonus.hybrid || statsCtx(s).bonus.electric) && s.stats.bestEcoReview < B.goalReviewScore4) {
    let unit = s.engines.find((e) => e.kind === (statsCtx(s).bonus.electric ? 'electric' : 'hybrid'));
    if (!unit) {
      const kind = statsCtx(s).bonus.electric ? 'electric' : 'hybrid';
      const engine = { ...newEngine(s.tech), name: kind === 'electric' ? 'Volta' : 'Duo', kind, cylinders: 4, size: 0.3, tune: 0.3, quality: 0.9, motor: 0.35, battery: 0.6, charge: 0.6, pack: 0.6 };
      s = act(s, 'saveEngine', { engine });
      return s;
    }
    const start0 = { ...newDesign('sedan'), name: 'Aurora', parts: { ...newDesign('sedan').parts, powertrain: 'own' }, ownEngine: unit };
    const r = optimise(s, start0, reviewScore(s), ['powertrain']);
    return start(s, mem, 'eco', r.design, can);
  }
  // 5. Level 4: a race car for the championship.
  if (s.level >= 4 && !mem.race) {
    const r = bestBody(s, s.level >= 5 ? ['supercar', 'coupe'] : ['coupe'], raceScore(s));
    return start(s, mem, 'race', { ...r.design, name: 'Velocette' }, can);
  }
  // 6. Level 4: an affordable car for Sunreach, where budgets are tight.
  if (s.level >= 4 && !mem.budget && s.regions.dealers.sunreach.open && !s.regions.sold.sunreach) {
    const r = bestBody(s, ['city', 'hatchback'], cheapScore(s));
    const cost = unitCost(s, r.design);
    return start(s, mem, 'budget', { ...r.design, name: 'Sunny' }, can, Math.round((cost * 1.15) / 50) * 50);
  }
  // 7. Every couple of years, a fresh mainstream car with the latest research.
  if (s.week - (mem.lastFresh || 0) > 96 && s.level >= 3) {
    mem.lastFresh = s.week;
    const r = bestBody(s, ['sedan', 'hatchback', 'suv', 'city'], profitScore(s, cap));
    return start(s, mem, 'mainstream', { ...r.design, name: `Series ${Math.floor(s.week / 48)}`.slice(0, 16) }, can);
  }
  return s;
}

function start(s, mem, purpose, design, can, priceOverride = null) {
  const d = cleanDesign(design);
  const st = carStats(d, ctx(s));
  // Not buildable yet: try again later (better parts and research may arrive), up to a point.
  if (!st.buildable) { mem[`${purpose}Tries`] = (mem[`${purpose}Tries`] || 0) + 1; if (mem[`${purpose}Tries`] > 6) mem[purpose] = -1; return s; }
  const price = priceOverride || suggestPrice(s, st.ratings, unitCost(s, d), 40).best;
  const before = s;
  s = act(s, 'buildPrototype', { design: d, price });
  if (s !== before) mem.building = purpose;
  return s;
}

// Plays on from wherever `s` is until the target level, or the week limit. Returns the state and the
// week each level was reached.
export function playOn(s, toLevel, maxWeeks, mem = {}) {
  const reached = {};
  let lowest = s.cash;
  while (s.level < toLevel && s.week < maxWeeks) {
    s = latePlayer(s, mem);
    // A recall: a sensible player owns up when the money is there.
    if (s.events.open && s.events.open.id === 'recall') s = act(s, 'chooseEvent', { option: s.cash > 200000 ? 'recall' : 'quiet' });
    const lv = s.level;
    s = botTick(s);
    if (s.report) s = act(s, 'closeReport');
    if (s.pendingReview !== null) s = act(s, 'closeReview');
    if (s.level > lv) reached[s.level] = s.week;
    if (s.week % B.weeksPerYear === 0) (mem.values || (mem.values = [])).push([s.week / B.weeksPerYear, brandValue(s), s.level, s.level4.team ? Math.round(teamPace(s)) : 0]);
    lowest = Math.min(lowest, s.cash);
  }
  return { state: s, reached, lowest, mem };
}

export function playToLegend(seed = 1, maxWeeks = 3200) {
  const two = playLevel2(seed);
  const reached = { 3: two.weeks };
  const mem = {};
  const r = playOn(two.state, 5, maxWeeks, mem);
  return { seed, state: r.state, reached: { ...reached, ...r.reached }, lowest: Math.min(two.lowest, r.lowest), legend: r.state.legend.week, mem };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const seeds = (process.argv[2] || '1,2,3').split(',').map(Number);
  for (const seed of seeds) {
    const t = Date.now();
    const r = playToLegend(seed);
    const s = r.state;
    console.log(`seed ${seed}: Level 3 week ${r.reached[3]}, Level 4 week ${r.reached[4] ?? '-'}, Level 5 week ${r.reached[5] ?? '-'} (${Math.round((Date.now() - t) / 1000)} s)`);
    console.log(`  goals done: ${Object.keys(s.goalsDone).join(' ')}`);
    console.log(`  cash ${s.cash}, lowest ${r.lowest}, value ${brandValue(s)}, ranks ${s.rivals.ranks.slice(-4).map((x) => x.rank).join(' ')}, rep ${Math.round(overallReputation(s))}, highlands ${s.stats.carsSoldHighlands}, regions ${s.stats.regionsSoldIn}, eco ${s.stats.bestEcoReview}, titles ${s.level4.titles}, lines ${s.factory.lines.length}, models ${s.models.filter((m) => m.onSale).map((m) => m.name).join('/')}`);
    console.log(`  mem ${JSON.stringify(r.mem)}`);
  }
}
