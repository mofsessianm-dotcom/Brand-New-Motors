// The factory: production lines of five stations, the bottleneck rule, parts stock, finished
// stock, the order backlog, defects and warranty. Pure: no DOM, and the only randomness is the
// seeded generator the weekly step already carries.
import { BALANCE as B } from '../data/balance.js';
import { SLOTS } from '../data/parts.js';
import { carStats, partOf } from './car.js';
import { discountOf, onTimeOf, deliveryOnTime } from './suppliers.js';
import { bonusOf, statsCtx } from './research.js';
import { partPriceFactor, materialNeed } from './materials.js';
import { partMaterial } from '../data/materials.js';

const F = B.factory;
export const STATIONS = ['body', 'paint', 'powertrain', 'assembly', 'inspection'];
const BUILD_STATIONS = 4; // the first four add faults; the fifth looks for them
const zeros = () => SLOTS.map(() => 0);
const round3 = (v) => Math.round(v * 1000) / 1000;

export function newFactory() {
  return {
    lines: [],
    lineSeq: 0,
    finished: {},   // model id -> [cars in stock, how many of those carry a fault]
    backlog: {},    // model id -> [[buyer group, week ordered], ...], oldest first
    warranty: { due: Array(F.warrantyMonths).fill(0), bill: Array(F.warrantyMonths).fill(0), carry: 0 },
    report: null,   // last week's factory report
  };
}

function newLine(id) {
  return {
    id, modelId: null, target: F.targetStart, training: 0, auto: true, downtime: 0,
    stations: STATIONS.map(() => ({ level: 1, workers: 1, robots: false })),
    stock: zeros(), incoming: zeros(), last: null,
  };
}

// A deep copy the weekly step may change freely.
export function copyFactory(f) {
  return {
    ...f,
    lines: f.lines.map((l) => ({ ...l, stations: l.stations.map((st) => ({ ...st })), stock: [...l.stock], incoming: [...l.incoming] })),
    finished: Object.fromEntries(Object.entries(f.finished).map(([k, v]) => [k, [...v]])),
    backlog: Object.fromEntries(Object.entries(f.backlog).map(([k, v]) => [k, v.map((o) => [...o])])),
    warranty: { due: [...f.warranty.due], bill: [...f.warranty.bill], carry: f.warranty.carry },
  };
}

// ---------- Capacity: a line is only as fast as its slowest station ----------
export const machineCapacity = (station) => F.levelCapacity[station.level - 1];
export function stationCapacity(station) {
  const machines = machineCapacity(station);
  return station.robots ? Math.round(machines * F.robotBoost) : Math.min(machines, station.workers * F.perWorker);
}
export const lineCapacities = (line) => line.stations.map(stationCapacity);
// The slowest station. With a tie, the first one along the line.
export function bottleneck(line) {
  const caps = lineCapacities(line);
  let index = 0;
  for (let i = 1; i < caps.length; i += 1) if (caps[i] < caps[index]) index = i;
  const st = line.stations[index];
  return { index, capacity: caps[index], shortOfCrew: !st.robots && st.workers * F.perWorker < machineCapacity(st) };
}
export const lineCapacity = (line) => bottleneck(line).capacity;

// ---------- Quality ----------
// The share of cars that leave the line with a fault nobody caught.
// `cut` is the share Manufacturing research removes.
export function defectRate(line, cut = 0) {
  let faults = 0;
  for (let i = 0; i < BUILD_STATIONS; i += 1) {
    faults += line.stations[i].robots ? F.faultRobot : F.faultWorker * (1 - F.trainingCut[line.training]);
  }
  const inspection = line.stations[BUILD_STATIONS];
  const caught = Math.min(0.98, F.inspectionCatch[inspection.level - 1] + (inspection.robots ? F.inspectionRobotBonus : 0));
  return round3(faults * (1 - caught) * (1 - cut));
}
const cutOf = (ctx) => (bonusOf(ctx) ? bonusOf(ctx).faultCut : 0);

// ---------- Parts ----------
// What one car's worth of each slot costs. The body panels line also carries the shell, the paint
// and the trim, so the ten add up to the car's build cost. With `sup` (the brand's supplier record),
// each part is priced after that supplier's discount; without it, at catalogue prices.
// With `mats` (the materials market), each part's price follows its material.
export function slotCosts(design, level, sup, mats) {
  const total = carStats(design, level).numbers.cost;
  const parts = SLOTS.map((slot) => partOf(design, slot));
  const costs = parts.map((p) => Math.round(p.cost));
  const panels = SLOTS.indexOf('panels');
  costs[panels] = Math.max(0, total - costs.reduce((n, c, i) => (i === panels ? n : n + c), 0));
  if (sup || mats) parts.forEach((p, i) => { costs[i] = Math.round(costs[i] - p.cost + p.cost * partPriceFactor(mats, p) * (1 - discountOf(sup, p.supplier))); });
  return costs;
}
// Material each slot's part uses, for in-house parts only: [{ material, need }] or null.
export const slotNeeds = (design) => SLOTS.map((slot) => { const p = partOf(design, slot); return p.inhouse ? { material: partMaterial(p), need: materialNeed(p) } : null; });
// Who makes each slot's part (null for one the brand makes itself).
export const slotSuppliers = (design) => SLOTS.map((slot) => partOf(design, slot).supplier || null);
// What one car really costs the brand to build, after supplier discounts.
export const unitCost = (state, design) => slotCosts(design, statsCtx(state), state.suppliers, state.materials).reduce((a, b) => a + b, 0);
const slotKey = (design, slot) => (slot === 'powertrain' && design.parts[slot] === 'own' && design.ownEngine ? `own${design.ownEngine.id}` : design.parts[slot]);

export const lineById = (state, id) => state.factory.lines.find((l) => l.id === id) || null;
export const lineOfModel = (state, modelId) => state.factory.lines.find((l) => l.modelId === modelId) || null;
export const finishedOf = (state, modelId) => (state.factory.finished[modelId] ? Math.round(state.factory.finished[modelId][0]) : 0);
export const backlogOf = (state, modelId) => (state.factory.backlog[modelId] ? state.factory.backlog[modelId].length : 0);
export const totalFinished = (factory) => Object.values(factory.finished).reduce((n, v) => n + v[0], 0);

// One worker's weekly wage at a station: better machines need more skilled hands.
export const wageAt = (station) => Math.round(F.wage * (1 + F.wageStep * (station.level - 1)));
export const stationWeeklyCost = (station) => (station.robots ? F.robotUpkeep * station.level : station.workers * wageAt(station));
// index: the line's place in the factory (0 for the first line): later lines pay a bigger lease.
export function lineWeeklyCost(line, index = 0) {
  return F.leasePerLine[Math.min(index, F.leasePerLine.length - 1)] + line.stations.reduce((n, st) => n + stationWeeklyCost(st), 0);
}
export const factoryWeeklyCost = (state) => state.factory.lines.reduce((n, l, i) => n + lineWeeklyCost(l, i), 0);

// Everything the interface needs to know about one line.
export function lineStatus(state, line) {
  const model = state.models.find((m) => m.id === line.modelId) || null;
  const caps = lineCapacities(line);
  const costs = model ? slotCosts(model.design, statsCtx(state), state.suppliers, state.materials) : zeros();
  return {
    model, caps, bottleneck: bottleneck(line), costs,
    defect: defectRate(line, cutOf(statsCtx(state))) + (model ? model.hiddenFaults || 0 : 0),
    weeklyCost: lineWeeklyCost(line, Math.max(0, state.factory.lines.indexOf(line))),
    // Weeks of building each part will last at the current target, counting what is on its way.
    weeksLeft: line.stock.map((n, i) => (line.target > 0 ? (n + line.incoming[i]) / line.target : Infinity)),
  };
}

// How many cars a month can be built of a model: its lines if it is on one, the garage if not.
export function lineCapacityOfModel(state, modelId) {
  const lines = state.factory.lines.filter((l) => l.modelId === modelId);
  return lines.length ? lines.reduce((n, l) => n + lineCapacity(l), 0) : null;
}

// ---------- Actions. Each returns a new state, or the same state when it is not allowed ----------
const spend = (state, cost) => ({ ...state, cash: state.cash - cost, weekSpend: { ...state.weekSpend, other: state.weekSpend.other + cost } });
const withLine = (state, id, change) => ({ ...state, factory: { ...state.factory, lines: state.factory.lines.map((l) => (l.id === id ? change(l) : l)) } });
const withStation = (line, index, change) => ({ ...line, stations: line.stations.map((st, i) => (i === index ? change(st) : st)) });

// Why the next line can or cannot be bought: { ok, cost, reason, level }
// The price of setting up a line, with the discount for leasing the first one again after the bank took it.
export function lineCost(state, index) {
  const full = F.lineCost[index];
  return index === 0 && state.money && state.money.factoryLost ? Math.round((full * B.money.releaseDiscount) / 50) * 50 : full;
}

export function nextLineInfo(state) {
  const count = state.factory.lines.length;
  if (count >= F.linesMax) return { ok: false, reason: 'max' };
  const cost = lineCost(state, count);
  const level = count === 0 ? F.unlockLevel : F.extraLinesLevel;
  if (state.level < level) return { ok: false, reason: 'level', level, cost };
  if (state.cash < cost) return { ok: false, reason: 'cash', cost };
  return { ok: true, cost };
}

export function buyLine(state, addNews) {
  const info = nextLineInfo(state);
  if (!info.ok) return state;
  const id = state.factory.lineSeq + 1;
  let s = spend(state, info.cost);
  if (s.money && s.money.factoryLost) s = { ...s, money: { ...s.money, factoryLost: false } };
  return addNews({ ...s, factory: { ...s.factory, lineSeq: id, lines: [...s.factory.lines, newLine(id)] } }, 'good', 'line_bought', { line: s.factory.lines.length + 1 });
}

// What pointing a line at a model would cost: { ok, cost, weeks, first, refund }
export function retoolInfo(state, line, modelId) {
  const model = state.models.find((m) => m.id === modelId);
  if (!line || !model || line.modelId === modelId || !carStats(model.design, statsCtx(state)).buildable) return { ok: false, reason: 'invalid' };
  const first = line.modelId === null;
  const cost = first ? 0 : F.toolingCost;
  const old = state.models.find((m) => m.id === line.modelId);
  let refund = 0;
  const keep = SLOTS.map(() => false);
  if (old) {
    const before = slotCosts(old.design, statsCtx(state), state.suppliers, state.materials); const after = slotCosts(model.design, statsCtx(state), state.suppliers, state.materials);
    SLOTS.forEach((slot, i) => {
      keep[i] = slotKey(old.design, slot) === slotKey(model.design, slot) && before[i] === after[i];
      if (!keep[i]) refund += (line.stock[i] + line.incoming[i]) * before[i] * F.partsReturnShare;
    });
  }
  refund = Math.round(refund);
  if (state.cash + refund < cost) return { ok: false, reason: 'cash', cost, refund, first, weeks: first ? F.setupWeeks : F.toolingWeeks };
  return { ok: true, cost, refund, first, keep, weeks: first ? F.setupWeeks : F.toolingWeeks };
}

export function setLineModel(state, lineId, modelId, addNews) {
  const line = lineById(state, lineId);
  const info = retoolInfo(state, line, modelId);
  if (!info.ok) return state;
  const oldId = line.modelId;
  let s = spend(state, info.cost);
  s = { ...s, cash: s.cash + info.refund };
  s = withLine(s, lineId, (l) => ({
    ...l, modelId, downtime: info.weeks, last: null,
    stock: l.stock.map((n, i) => (info.keep[i] ? n : 0)), incoming: l.incoming.map((n, i) => (info.keep[i] ? n : 0)),
  }));
  // Buyers waiting for a hand-built car now wait for the line, and the other way round.
  const backlog = { ...s.factory.backlog };
  let models = s.models;
  const fresh = models.find((m) => m.id === modelId);
  backlog[modelId] = [...(backlog[modelId] || []), ...fresh.queue.map((g) => [g, s.week])].slice(0, F.backlogMax);
  models = models.map((m) => (m.id === modelId ? { ...m, queue: [] } : m));
  if (oldId !== null && !s.factory.lines.some((l) => l.modelId === oldId)) {
    const waiting = (backlog[oldId] || []).map((o) => o[0]);
    delete backlog[oldId];
    models = models.map((m) => (m.id === oldId ? { ...m, queue: [...m.queue, ...waiting].slice(0, F.backlogMax) } : m));
  }
  s = { ...s, models, factory: { ...s.factory, backlog } };
  return addNews(s, 'info', info.first ? 'line_setup' : 'line_retool', { line: s.factory.lines.findIndex((l) => l.id === lineId) + 1, model: fresh.name, weeks: info.weeks });
}

export function setLineTarget(state, lineId, target) {
  const line = lineById(state, lineId);
  const value = Math.max(0, Math.min(F.targetMax, Math.round(target)));
  if (!line || !Number.isFinite(value) || value === line.target) return state;
  return withLine(state, lineId, (l) => ({ ...l, target: value }));
}

// What a station change would cost, and whether it is allowed.
export function stationOptions(state, line, index) {
  const st = line && line.stations[index];
  if (!st) return null;
  const afford = (cost) => state.cash >= cost;
  const cut = bonusOf(statsCtx(state)) ? bonusOf(statsCtx(state)).upgradeCut : 0; // Manufacturing research
  const upgradeCost = st.level < F.levelMax ? Math.round((F.upgradeCost[st.level - 1] * (1 - cut)) / 50) * 50 : null;
  return {
    upgrade: { cost: upgradeCost, ok: upgradeCost !== null && afford(upgradeCost), max: upgradeCost === null },
    hire: { cost: F.hireCost, ok: !st.robots && st.workers < F.workersMax && afford(F.hireCost), max: st.robots || st.workers >= F.workersMax },
    fire: { ok: !st.robots && st.workers > 1 },
    robots: { cost: F.robotCost, ok: !st.robots && afford(F.robotCost), done: st.robots },
  };
}

export function changeStation(state, lineId, index, what, addNews) {
  const line = lineById(state, lineId);
  const options = stationOptions(state, line, index);
  if (!options || !options[what] || !options[what].ok) return state;
  const n = state.factory.lines.indexOf(line) + 1;
  if (what === 'upgrade') return withLine(spend(state, options.upgrade.cost), lineId, (l) => withStation(l, index, (st) => ({ ...st, level: st.level + 1 })));
  if (what === 'hire') return withLine(spend(state, options.hire.cost), lineId, (l) => withStation(l, index, (st) => ({ ...st, workers: st.workers + 1 })));
  if (what === 'fire') return withLine(state, lineId, (l) => withStation(l, index, (st) => ({ ...st, workers: st.workers - 1 })));
  const s = withLine(spend(state, options.robots.cost), lineId, (l) => withStation(l, index, (st) => ({ ...st, robots: true, workers: 0 })));
  return addNews(s, 'good', 'robots_fitted', { line: n, station: STATIONS[index] });
}

export function trainingInfo(state, line) {
  if (!line || line.training >= F.trainingMax) return { ok: false, max: true };
  const cost = F.trainingCost[line.training];
  return { ok: state.cash >= cost, cost, max: false };
}
export function trainLine(state, lineId) {
  const info = trainingInfo(state, lineById(state, lineId));
  if (!info.ok) return state;
  return withLine(spend(state, info.cost), lineId, (l) => ({ ...l, training: l.training + 1 }));
}

// How far below zero a parts order may take the till. Normally not at all. But when buyers are
// already waiting for this line's car, the supplier sends parts for a few of them on account,
// so an empty till can never leave a line stuck for good.
export function partsCredit(fac, line, costs) {
  const waiting = line.modelId === null ? 0 : (fac.backlog[line.modelId] || []).length;
  return Math.min(waiting, F.creditCars) * costs.reduce((a, b) => a + b, 0);
}

// Ordering parts by hand: `count` cars' worth of one slot, or of every slot when slot is null.
// Parts arrive at the start of next week.
export function partsOrderInfo(state, line, slot, count) {
  const model = line && state.models.find((m) => m.id === line.modelId);
  const n = Math.round(count);
  const index = slot === null || slot === undefined ? -1 : SLOTS.indexOf(slot);
  if (!model || !Number.isFinite(n) || n < 1 || n > F.targetMax * 4 || (slot != null && index < 0)) return { ok: false, reason: 'invalid' };
  const costs = slotCosts(model.design, statsCtx(state), state.suppliers, state.materials);
  const cost = index < 0 ? n * costs.reduce((a, b) => a + b, 0) : n * costs[index];
  if (state.cash - cost < -partsCredit(state.factory, line, costs)) return { ok: false, reason: 'cash', cost };
  // What goes to each supplier, for their stars and any contract.
  const bySupplier = {};
  slotSuppliers(model.design).forEach((id, i) => { if (id && (index < 0 || i === index)) bySupplier[id] = (bySupplier[id] || 0) + n * costs[i]; });
  return { ok: true, cost, index, n, bySupplier };
}
export function orderParts(state, lineId, slot, count) {
  const info = partsOrderInfo(state, lineById(state, lineId), slot, count);
  if (!info.ok) return state;
  const sup = { ...(state.weekSpend.sup || {}) };
  for (const [id, v] of Object.entries(info.bySupplier)) sup[id] = (sup[id] || 0) + v;
  const s = { ...state, cash: state.cash - info.cost, weekSpend: { ...state.weekSpend, parts: (state.weekSpend.parts || 0) + info.cost, sup } };
  return withLine(s, lineId, (l) => ({ ...l, incoming: l.incoming.map((v, i) => (info.index < 0 || i === info.index ? v + info.n : v)) }));
}

export function setAutoReorder(state, lineId, on) {
  const line = lineById(state, lineId);
  if (!line || line.auto === !!on) return state;
  return withLine(state, lineId, (l) => ({ ...l, auto: !!on }));
}

// A model taken off sale: its finished stock goes to a trader, and waiting buyers are let go.
export function clearModel(state, modelId, addNews) {
  const stock = finishedOf(state, modelId);
  const model = state.models.find((m) => m.id === modelId);
  if (!model || (!stock && !state.factory.backlog[modelId])) return state;
  const finished = { ...state.factory.finished }; const backlog = { ...state.factory.backlog };
  delete finished[modelId]; delete backlog[modelId];
  const cash = Math.round(stock * carStats(model.design, statsCtx(state)).numbers.cost * F.clearanceShare);
  const s = { ...state, cash: state.cash + cash, factory: { ...state.factory, finished, backlog } };
  return stock ? addNews(s, 'info', 'clearance', { model: model.name, count: stock, cash }) : s;
}

// ---------- The weekly step. These work on the fresh copy the weekly step made ----------

// Deliveries arrive (a few a week late, depending on the supplier), then every line builds what its
// slowest station, its target, its parts and the yard allow. `delivery` is { seed, suppliers }.
// Returns { built, ownEngine, stopped: [{ line, slot }], late: [{ line, slot }] }.
export function produce(fac, models, level, week, delivery = null) {
  let built = 0; let ownEngine = false;
  const stopped = []; const late = [];
  let room = Math.max(0, F.yardMax - Math.round(totalFinished(fac)));
  fac.lines.forEach((line, n) => {
    const model = models.find((m) => m.id === line.modelId);
    const makers = model ? slotSuppliers(model.design) : SLOTS.map(() => null);
    line.stock = line.stock.map((v, i) => {
      if (!line.incoming[i]) return v;
      const ok = !delivery || deliveryOnTime(delivery.seed, week, line.id, i, onTimeOf(delivery.suppliers, makers[i]));
      if (!ok) { late.push({ line: n + 1, slot: SLOTS[i] }); return v; }
      const got = line.incoming[i];
      line.incoming[i] = 0;
      return v + got;
    });
    const before = line.last;
    const stats = model ? carStats(model.design, level) : null;
    const neck = bottleneck(line);
    const last = { built: 0, limit: 'idle', slot: null };
    if (!model || !stats.buildable) last.limit = 'idle';
    else if (!model.onSale) last.limit = 'offsale';
    else if (line.downtime > 0) { line.downtime -= 1; last.limit = 'retool'; }
    else if (line.target <= 0) last.limit = 'target';
    else {
      let count = Math.min(line.target, neck.capacity);
      last.limit = line.target <= neck.capacity ? 'target' : 'station';
      let short = 0;
      for (let i = 1; i < SLOTS.length; i += 1) if (line.stock[i] < line.stock[short]) short = i;
      if (line.stock[short] < count) { count = line.stock[short]; last.limit = 'parts'; last.slot = SLOTS[short]; }
      if (room < count) { count = room; last.limit = 'yard'; last.slot = null; }
      if (count > 0) {
        line.stock = line.stock.map((v) => v - count);
        const fin = fac.finished[model.id] || [0, 0];
        fac.finished[model.id] = [fin[0] + count, round3(fin[1] + count * Math.min(1, defectRate(line, cutOf(level)) + (model.hiddenFaults || 0)))];
        model.lastBuiltWeek = week;
        room -= count; built += count; last.built = count;
        if (stats.ownEngine) ownEngine = true;
      } else if (last.limit === 'parts' && !(before && before.limit === 'parts' && before.built === 0)) stopped.push({ line: n + 1, slot: last.slot });
    }
    line.last = last;
  });
  return { built, ownEngine, stopped, late };
}

// Takes one car of a model out of finished stock. Returns the share of it that carries a fault.
export function takeFinished(fac, modelId) {
  const fin = fac.finished[modelId];
  if (!fin || fin[0] < 1) return null;
  const bad = fin[1] / fin[0];
  if (fin[0] - 1 < 1) delete fac.finished[modelId];
  else fac.finished[modelId] = [fin[0] - 1, round3(Math.max(0, fin[1] - bad))];
  return bad;
}

// A faulty car that has been sold comes back some time in the following months.
export function addWarranty(fac, badShare, buildCost) {
  if (badShare <= 0) return;
  const months = F.warrantyMonths;
  fac.warranty.due = fac.warranty.due.map((v) => round3(v + badShare / months));
  fac.warranty.bill = fac.warranty.bill.map((v) => Math.round((v + (badShare / months) * buildCost * F.claimCostShare) * 100) / 100);
}

// Month end: this month's claims come in. Returns { claims (a whole number for the news), exact, cost }.
export function warrantyMonth(fac) {
  const exact = fac.warranty.due[0];
  const cost = Math.round(fac.warranty.bill[0]);
  const total = exact + fac.warranty.carry;
  const claims = Math.floor(total + 1e-9);
  fac.warranty = { due: [...fac.warranty.due.slice(1), 0], bill: [...fac.warranty.bill.slice(1), 0], carry: round3(total - claims) };
  return { claims, exact, cost };
}

// Auto-reorder tops each line up to a few weeks of parts, counting what is already on its way.
// Returns what it spent.
// `sup` is the brand's supplier record, for discounts; `bySupplier` collects what each supplier is paid.
export function autoReorder(fac, models, level, cashIn, sup = null, bySupplier = {}, mats = null) {
  let cash = cashIn; let spent = 0;
  for (const line of fac.lines) {
    const model = models.find((m) => m.id === line.modelId);
    if (!line.auto || !model || !model.onSale || line.target <= 0) continue;
    const costs = slotCosts(model.design, level, sup, mats);
    const makers = slotSuppliers(model.design);
    const needs = slotNeeds(model.design);
    const want = Math.ceil(line.target * F.reorderWeeks);
    const credit = partsCredit(fac, line, costs);
    // Order whole cars' worth first, so one missing part never strands the rest.
    const need = line.stock.map((v, i) => Math.max(0, want - v - line.incoming[i]));
    for (let round = Math.max(...need); round > 0; round -= 1) {
      let cost = 0;
      need.forEach((n, i) => { if (n >= round) cost += costs[i]; });
      if (cash - cost < -credit) break;
      need.forEach((n, i) => { if (n >= round) { line.incoming[i] += 1; if (makers[i]) bySupplier[makers[i]] = (bySupplier[makers[i]] || 0) + costs[i]; if (needs[i]) bySupplier[`mat:${needs[i].material}`] = (bySupplier[`mat:${needs[i].material}`] || 0) + needs[i].need; } });
      cash -= cost; spent += cost;
    }
  }
  return spent;
}

// One plain suggestion for the weekly report: { id, line, station, slot }.
export function suggestion(fac, models, report) {
  const lines = fac.lines;
  const at = (i) => ({ line: i + 1 });
  if (!lines.length) return { id: 'none' };
  let i = lines.findIndex((l) => l.modelId === null);
  if (i >= 0) return { id: 'assign', ...at(i) };
  i = lines.findIndex((l) => l.last && l.last.limit === 'parts');
  if (i >= 0) return { id: lines[i].auto ? 'parts_catching_up' : 'parts', ...at(i), slot: lines[i].last.slot };
  i = lines.findIndex((l) => l.last && l.last.limit === 'retool');
  if (i >= 0 && lines.length === 1) return { id: 'retool', ...at(i) };
  const waiting = (l) => (fac.backlog[l.modelId] || []).length;
  i = lines.findIndex((l) => l.last && l.last.limit === 'station' && waiting(l) > 0);
  if (i >= 0) { const neck = bottleneck(lines[i]); return { id: neck.shortOfCrew ? 'hire' : 'upgrade', ...at(i), station: STATIONS[neck.index] }; }
  i = lines.findIndex((l) => l.last && l.last.limit === 'target' && waiting(l) > 0);
  if (i >= 0) {
    const neck = bottleneck(lines[i]);
    if (lines[i].target < neck.capacity) return { id: 'raise_target', ...at(i) };
    return { id: neck.shortOfCrew ? 'hire' : 'upgrade', ...at(i), station: STATIONS[neck.index] };
  }
  i = lines.findIndex((l) => l.last && l.last.limit === 'yard');
  if (i >= 0) return { id: 'yard', ...at(i) };
  if (report.stock > F.yardFree && report.built > report.sold) return { id: 'lower_target', line: 1 };
  i = lines.findIndex((l) => { const m = models.find((x) => x.id === l.modelId); return defectRate(l) + (m ? m.hiddenFaults || 0 : 0) > F.qualityTipAt; });
  if (i >= 0) return { id: 'quality', ...at(i) };
  i = lines.findIndex((l) => l.last && l.last.limit === 'offsale');
  if (i >= 0) return { id: 'offsale', ...at(i) };
  return { id: 'steady' };
}

// ---------- Validation ----------
export function validateFactory(f, models) {
  const isInt = (v) => Number.isInteger(v);
  const count = (v) => isInt(v) && v >= 0;
  const num = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  if (!f || typeof f !== 'object' || !Array.isArray(f.lines) || f.lines.length > F.linesMax || !isInt(f.lineSeq)) return false;
  const ids = new Set(models.map((m) => m.id));
  for (const l of f.lines) {
    if (!isInt(l.id) || !(l.modelId === null || ids.has(l.modelId))) return false;
    if (!count(l.target) || l.target > F.targetMax || !isInt(l.training) || l.training < 0 || l.training > F.trainingMax) return false;
    if (typeof l.auto !== 'boolean' || !count(l.downtime)) return false;
    if (!Array.isArray(l.stations) || l.stations.length !== STATIONS.length) return false;
    if (!l.stations.every((st) => isInt(st.level) && st.level >= 1 && st.level <= F.levelMax && count(st.workers) && st.workers <= F.workersMax
      && typeof st.robots === 'boolean' && (st.robots || st.workers >= 1))) return false;
    if (![l.stock, l.incoming].every((a) => Array.isArray(a) && a.length === SLOTS.length && a.every(count))) return false;
    if (l.last !== null && (typeof l.last !== 'object' || !count(l.last.built) || typeof l.last.limit !== 'string')) return false;
  }
  if (new Set(f.lines.map((l) => l.id)).size !== f.lines.length) return false;
  if (!f.finished || typeof f.finished !== 'object' || !Object.entries(f.finished).every(([k, v]) => ids.has(Number(k)) && Array.isArray(v) && count(v[0]) && num(v[1]))) return false;
  if (!f.backlog || typeof f.backlog !== 'object' || !Object.entries(f.backlog).every(([k, v]) => ids.has(Number(k)) && Array.isArray(v) && v.length <= F.backlogMax
    && v.every((o) => Array.isArray(o) && typeof o[0] === 'string' && isInt(o[1])))) return false;
  const w = f.warranty;
  if (!w || ![w.due, w.bill].every((a) => Array.isArray(a) && a.length === F.warrantyMonths && a.every(num)) || !num(w.carry)) return false;
  if (f.report !== null && (typeof f.report !== 'object' || !isInt(f.report.w))) return false;
  return true;
}
