// The one place state changes. reduce(state, action) returns a new state and never touches the DOM.
import { BALANCE as B } from '../data/balance.js';
import { FLAVOUR_NEWS } from '../data/news.js';
import { next, nextInt, seedFrom } from './rng.js';
import { applyGoals } from './goals.js';
import { PALETTE } from '../data/palette.js';
import { FOCUS_IDS } from '../data/focus.js';
import { NAME_MAX, SLOGAN_MAX } from '../data/names.js';
import { LOGO_LIMITS } from '../data/logo-parts.js';
import { STAT_KEYS, FLAG_KEYS } from '../data/goals.js';
import { checkText } from './text-filter.js';
import { validateLogo, clampLayer } from './logo.js';
import { cleanDesign, freeDesignName, carStats, partOf } from './car.js';
import { runWeek, garageCapacity } from './week.js';
import { verdicts, suggestPrice } from './market.js';
import { emptyYear } from './state.js';
import { cleanEngine, toolingFor } from './engine.js';
import { trackOpen, buildPrototype, runTests, trackWeek, fixFault, scrapPrototype, launchPrototype } from './track.js';
import { overdraftWeek, takeRescue, buyBackShare, takeGrant } from './money.js';
import { signContract, cancelContract } from './suppliers.js';
import { startProject, cancelProject, researchWeek } from './research.js';
import { launchAd, marketingWeek } from './marketing.js';
import { changeTeam, hireStar, letStarGo, researchSpeed } from './staff.js';
import { openDealer, closeDealer } from './regions.js';
import { rivalsWeek, yearRankings } from './rivals.js';
import { materialsWeek, buyAhead, toolUp, isTooled } from './materials.js';
import { eventsWeek, chooseEvent, takeLoan, repayLoan } from './events.js';
import { motorsportWeek, seasonEnd, seasonStart, showWeek, awardsNight, rulesWeek, recallCheck, enterTeam, leaveTeam, bookShow, closeAwards } from './level4.js';
import { becomeLegend, challengeWeek } from './legend.js';
import { targetsWeek } from './targets.js';
import { ordersWeek, acceptOrder, declineOrder, makeOffer } from './orders.js';
import { buyBuilding, buildingBonus, buildingsWeek } from './buildings.js';
import { checkTrophies } from './trophies.js';
import { nextTour, tourNext, TOUR_STEPS } from './tour.js';
import { EVENTS } from '../data/events.js';
const EVENT_IDS = EVENTS.map((e) => e.id);
import { SLOTS as ALL_SLOTS } from '../data/parts.js';
import { brandValue } from './money.js';
import { carStats as statsOf } from './car.js';
import { buyLine, setLineModel, setLineTarget, changeStation, trainLine, orderParts, setAutoReorder, clearModel, lineCapacityOfModel } from './factory.js';
import { statsCtx } from './research.js';

// Whether the brand is undercutting the rivals in a region: its cars there priced well below what
// their keenest buyers think they are worth. Rivals answer with a price war.
function undercutting(state, region) {
  const ratios = [];
  for (const m of state.models.filter((x) => x.onSale)) {
    const st = statsOf(m.design, statsCtx(state));
    const vs = verdicts(state, st.ratings, m.price, region).filter((v) => v.appeal > 0);
    if (vs.length) ratios.push(m.price / Math.max(...vs.map((v) => v.worth)));
  }
  return ratios.length > 0 && ratios.reduce((a, b) => a + b, 0) / ratios.length < B.rivals.warAt;
}

export function addNews(state, kind, key, params = {}) {
  const id = state.newsSeq + 1;
  const news = [{ id, week: state.week, kind, key, params }, ...state.news].slice(0, B.newsMax);
  return { ...state, news, newsSeq: id };
}

function tickWeek(state) {
  let s = { ...state, week: state.week + 1 };
  let rng = s.rng;
  let roll;
  [roll, rng] = next(rng); // one draw every week keeps later systems in step with the calendar
  void roll;

  if (s.week >= s.nextFlavourWeek) {
    const pool = FLAVOUR_NEWS[s.level];
    let gap;
    [gap, rng] = nextInt(rng, B.flavourGapMax - B.flavourGapMin + 1);
    s.nextFlavourWeek = s.week + B.flavourGapMin + gap;
    if (pool && pool.length) {
      let index;
      [index, rng] = nextInt(rng, pool.length);
      s = addNews(s, 'info', pool[index]);
    }
  }
  s.rng = rng;

  s = runWeek(s, addNews);
  s = trackWeek(s, addNews);
  s = researchWeek(s, addNews, researchSpeed(s));
  s = marketingWeek(s, s.meters, addNews);
  s = rivalsWeek(s, addNews, (region) => undercutting(s, region));
  s = materialsWeek(s);
  s = eventsWeek(s, addNews);
  s = motorsportWeek(s, addNews);
  s = showWeek(s, addNews);
  s = rulesWeek(s, addNews);
  s = recallCheck(s);
  s = challengeWeek(s, addNews);
  s = targetsWeek(s, addNews);
  s = ordersWeek(s, addNews);
  s = buildingsWeek(s);
  s = overdraftWeek(s, addNews);

  if (s.week % B.weeksPerYear === 0) {
    const year = s.week / B.weeksPerYear; // the year that just ended
    const history = [...s.history, { year, cash: Math.round(s.cash), level: s.level, sold: s.stats.carsSold }]
      .slice(-B.historyMaxYears);
    // The year-end report: what sold, what it earned, and the best seller.
    const y = s.year;
    const bestId = Object.keys(y.byModel).sort((a, b) => y.byModel[b] - y.byModel[a])[0];
    const best = bestId ? s.models.find((m) => String(m.id) === bestId) : null;
    const report = { year, sold: y.sold, income: Math.round(y.income), costs: Math.round(y.costs), profit: Math.round(y.income - y.costs),
      best: best ? { id: best.id, name: best.name, sold: y.byModel[bestId] } : null };
    s = yearRankings({ ...s, history, report, year: emptyYear() }, brandValue(s), year, addNews);
    s = seasonEnd(s, addNews);
    s = awardsNight(s, year, addNews);
    s = seasonStart(s);
    s = addNews(s, 'info', 'year_begins', { year: year + 1 });
  }
  // Trophies last, so the year end's championship and awards count the same week.
  return checkTrophies(s, addNews);
}

export function allowedSpeed(state, speed) {
  if (!B.speeds.includes(speed)) return false;
  if (speed === 4 && state.level < B.speed4UnlockLevel) return false;
  return true;
}

// Speed actually used by the clock. Cash below zero caps it at 1x.
export function effectiveSpeed(state) {
  if (state.cash < 0) return 1;
  return allowedSpeed(state, state.speed) ? state.speed : 1;
}

// What a rebrand would cost right now. Free up to the level set in the balance file.
export function rebrandCost(state) {
  return state.level > B.rebrandFreeUntilLevel ? B.rebrandFee : 0;
}

// Cleans up a brand the player has edited. Returns null if any part of it is not allowed.
export function checkBrand(input) {
  if (!input) return null;
  const name = checkText(input.name, { max: NAME_MAX });
  const slogan = checkText(input.slogan, { max: SLOGAN_MAX, allowEmpty: true });
  if (!name.ok || !slogan.ok) return null;
  if (!input.logo || !Array.isArray(input.logo.layers)) return null;
  const logo = { ...(input.logo.finish ? { finish: input.logo.finish } : {}), layers: input.logo.layers.map((l) => (l.kind === 'text' ? { ...clampLayer(l), text: String(l.text || '').trim() } : clampLayer(l))) };
  if (validateLogo(logo).length) return null;
  // Every text layer passes the word filter (there can be two since session 8).
  for (const tl of logo.layers.filter((l) => l.kind === 'text')) if (!checkText(tl.text, { max: LOGO_LIMITS.textMax }).ok) return null;
  const colours = input.colours;
  if (!Array.isArray(colours) || colours.length !== 2 || colours[0] === colours[1]
    || !colours.every((id) => PALETTE.some((c) => c.id === id))) return null;
  return { name: name.text, slogan: slogan.text, logo, colours: [...colours] };
}

function setBrand(state, input) {
  const clean = checkBrand(input);
  if (!clean) return state;
  const before = state.brand;
  const same = clean.name === before.name && clean.slogan === before.slogan
    && JSON.stringify(clean.logo) === JSON.stringify(before.logo) && clean.colours.join() === before.colours.join();
  if (same) return state;
  const cost = rebrandCost(state);
  if (cost > state.cash) return state;
  let s = { ...state, brand: { ...before, ...clean } };
  if (cost > 0) {
    const keep = 1 - B.rebrandAwarenessLoss;
    const awareness = Object.fromEntries(Object.entries(state.meters.awareness)
      .map(([region, groups]) => [region, Object.fromEntries(Object.entries(groups).map(([g, v]) => [g, Math.round(v * keep * 100) / 100]))]));
    s = { ...s, cash: state.cash - cost, meters: { ...state.meters, awareness } };
    s = addNews(s, 'info', 'rebrand', { brand: clean.name, cost });
  }
  return s;
}

// Why a focus change is or is not allowed: { ok, first, cost, reason, weeksLeft }
export function focusChange(state, focus) {
  const valid = Array.isArray(focus) && focus.length === 2 && focus[0] !== focus[1] && focus.every((f) => FOCUS_IDS.includes(f));
  if (!valid) return { ok: false, reason: 'invalid' };
  if (state.stats.carsSold < 1) return { ok: false, reason: 'no_sale' };
  const now = state.brand.focus;
  if (now.length < 2) return { ok: true, first: true, cost: 0 };
  const changed = focus.filter((f) => !now.includes(f)).length;
  if (changed === 0) return { ok: false, reason: 'same' };
  if (changed > 1) return { ok: false, reason: 'one_at_a_time' };
  const last = state.brand.lastFocusSwapWeek;
  if (last !== null && state.week - last < B.focusSwapGapWeeks) return { ok: false, reason: 'too_soon', weeksLeft: B.focusSwapGapWeeks - (state.week - last) };
  if (state.cash < B.focusSwapFee) return { ok: false, reason: 'cash', cost: B.focusSwapFee };
  return { ok: true, first: false, cost: B.focusSwapFee };
}

function setFocus(state, focus) {
  const verdict = focusChange(state, focus);
  if (!verdict.ok) return state;
  if (verdict.first) {
    const s = { ...state, brand: { ...state.brand, focus: [...focus] }, flags: { ...state.flags, brandIdentity: true } };
    return addNews(s, 'good', 'focus_chosen', { a: focus[0], b: focus[1] });
  }
  const s = {
    ...state,
    cash: state.cash - verdict.cost,
    brand: { ...state.brand, focus: [...focus], lastFocusSwapWeek: state.week },
    meters: { ...state.meters, identity: Math.round(state.meters.identity * B.focusSwapIdentityKeep * 100) / 100 },
  };
  return addNews(s, 'info', 'focus_swapped', { a: focus[0], b: focus[1] });
}

// ---------- Level 1: models, the garage, flyers ----------
export function priceLimits(cost) {
  const step = B.market.priceStep;
  return { min: Math.ceil((cost * 0.9) / step) * step, max: Math.ceil((cost * B.market.priceMaxShare) / step) * step };
}
const cleanPrice = (price, cost) => {
  const { min, max } = priceLimits(cost);
  return Number.isFinite(price) ? Math.max(min, Math.min(max, Math.round(price / B.market.priceStep) * B.market.priceStep)) : null;
};
export const modelsOnSale = (state) => state.models.filter((m) => m.onSale).length;
// The headquarters makes room for more models on sale.
export const modelsMax = (state) => B.modelsMax[(state ? state.level : 1) - 1] + (state ? buildingBonus(state).models : 0);

// A design may only use in-house bodies and chassis the brand has tooled up for.
export const untooled = (state, design) => ALL_SLOTS.some((slot) => { const p = partOf(design, slot); return p.inhouse && !isTooled(state, p.id); });

function launchModel(state, designIn, priceIn, extra = null) {
  const design = cleanDesign(designIn);
  if (untooled(state, design)) return state;
  const stats = carStats(design, statsCtx(state));
  if (!stats.buildable || modelsOnSale(state) >= modelsMax(state)) return state;
  const price = cleanPrice(priceIn, stats.numbers.cost);
  if (price === null) return state;
  const id = state.modelSeq + 1;
  const name = freeDesignName(state.models, checkText(design.name, { max: NAME_MAX }).ok ? design.name : '');
  const queue = [];
  // The very first car: a neighbour orders one straight away, as long as the price is not silly.
  if (state.stats.carsSold === 0 && !state.models.length && price <= stats.numbers.cost * B.garage.firstOrderMaxShare) {
    const keen = verdicts(state, stats.ratings, price).sort((a, b) => b.appeal - a.appeal)[0];
    queue.push(keen.buyer.id);
  }
  // hiddenFaults: the share of cars with a fault the design itself causes. A car launched from the
  // Test Track carries whatever was not found and fixed there, and its magazine review.
  const model = { id, name, design: { ...design, name }, price, onSale: true, launchedWeek: state.week, sold: 0, revenue: 0, queue, lastBuiltWeek: state.week, hiddenFaults: 0, review: null, ...(extra || {}) };
  return addNews({ ...state, modelSeq: id, models: [...state.models, model] }, 'good', 'launch', { model: name });
}

function patchModel(state, id, patch) {
  const m = state.models.find((x) => x.id === id);
  if (!m) return state;
  const next = patch(m);
  return next === m ? state : { ...state, models: state.models.map((x) => (x.id === id ? next : x)) };
}

export function upgradeInfo(state, id) {
  const G = B.garage;
  if (id === 'tools') return { cost: G.toolsCost, owned: state.garage.tools, ready: true, capacity: G.toolsCapacity };
  return { cost: G.helperCost, owned: state.garage.helper, ready: state.garage.tools, capacity: G.helperCapacity, wage: G.helperWage };
}

function nextGuide(s) {
  let g = s.guide;
  if (g === 'design' && s.designs.length) g = 'price';
  if (g === 'price' && s.models.length) g = 'sell';
  if (g === 'sell' && s.stats.carsSold >= 1) g = 'brand';
  if (g === 'brand' && s.brand.focus.length === 2) g = 'done';
  return g === s.guide ? s : { ...s, guide: g };
}

export { garageCapacity, suggestPrice, trackOpen };

// Cars a month that can be built of one model: its line if it is on one, the garage if not.
export function buildCapacityPerMonth(state, modelId) {
  const line = modelId == null ? null : lineCapacityOfModel(state, modelId);
  return (line === null ? garageCapacity(state) : line) * B.weeksPerMonth;
}

export function reduce(state, action) {
  let s = state;
  switch (action.type) {
    case 'tick':
      // When the overdraft has run out, time waits until the player picks a rescue deal (or the money turns up).
      if (state.money.rescueDue && state.cash < 0) return state;
      s = tickWeek(state);
      break;
    // ---------- Special orders and buildings ----------
    case 'acceptOrder':
      s = acceptOrder(state, Number(action.id), Number(action.model), addNews);
      if (s === state) return state;
      break;
    case 'declineOrder':
      s = declineOrder(state, Number(action.id));
      if (s === state) return state;
      break;
    case 'buyBuilding':
      s = buyBuilding(state, action.building, addNews);
      if (s === state) return state;
      break;
    // ---------- Going broke ----------
    // ---------- Suppliers ----------
    // ---------- Research ----------
    case 'startResearch':
      s = startProject(state, action.branch, addNews);
      if (s === state) return state;
      break;
    case 'cancelResearch':
      s = cancelProject(state, addNews);
      if (s === state) return state;
      break;
    // ---------- Marketing ----------
    // ---------- Staff ----------
    case 'changeTeam':
      s = changeTeam(state, action.team, action.what, addNews);
      if (s === state) return state;
      break;
    case 'hireStar':
      s = hireStar(state, action.star, addNews);
      if (s === state) return state;
      break;
    case 'letStarGo':
      s = letStarGo(state, action.star, addNews);
      if (s === state) return state;
      break;
    // ---------- Regions ----------
    // ---------- Materials and in-house parts ----------
    // ---------- Events and the loan ----------
    // ---------- Level 4 ----------
    case 'enterTeam':
      s = enterTeam(state, action.model, Number(action.budget), addNews);
      if (s === state) return state;
      break;
    case 'leaveTeam':
      s = leaveTeam(state, addNews);
      if (s === state) return state;
      break;
    case 'bookShow':
      s = bookShow(state, action.model, action.stand, addNews, !!action.concept);
      if (s === state) return state;
      break;
    case 'closeAwards':
      s = closeAwards(state);
      if (s === state) return state;
      break;
    case 'chooseEvent':
      s = chooseEvent(state, action.option, addNews);
      if (s === state) return state;
      break;
    case 'takeLoan':
      s = takeLoan(state, Number(action.amount), brandValue(state), addNews);
      if (s === state) return state;
      break;
    case 'repayLoan':
      s = repayLoan(state, addNews);
      if (s === state) return state;
      break;
    case 'buyAhead':
      s = buyAhead(state, action.material);
      if (s === state) return state;
      break;
    case 'toolUp':
      s = toolUp(state, action.part, !!statsCtx(state).bonus.inhouse, addNews);
      if (s === state) return state;
      break;
    case 'openDealer':
      s = openDealer(state, action.region, addNews);
      if (s === state) return state;
      break;
    case 'closeDealer':
      s = closeDealer(state, action.region, addNews);
      if (s === state) return state;
      break;
    case 'launchAd':
      s = launchAd(state, action.ad, addNews);
      if (s === state) return state;
      break;
    case 'signContract':
      s = signContract(state, action.supplier, Number(action.weeks), addNews);
      if (s === state) return state;
      break;
    case 'cancelContract':
      s = cancelContract(state, action.supplier, addNews);
      if (s === state) return state;
      break;
    case 'takeRescue':
      s = takeRescue(state, action.id, addNews);
      if (s === state) return state;
      break;
    case 'buyBackShare':
      s = buyBackShare(state, addNews);
      if (s === state) return state;
      break;
    case 'takeGrant':
      s = takeGrant(state, addNews);
      if (s === state) return state;
      break;
    case 'setSpeed':
      if (!allowedSpeed(state, action.speed)) return state;
      s = { ...state, speed: action.speed, paused: false };
      break;
    case 'setPaused':
      if (state.paused === !!action.paused) return state;
      s = { ...state, paused: !!action.paused };
      break;
    case 'setBrand':
      s = setBrand(state, action.brand);
      if (s === state) return state;
      break;
    case 'setFocus':
      s = setFocus(state, action.focus);
      if (s === state) return state;
      break;
    case 'saveDesign': {
      // Saves a new design (no id) or replaces the saved one with the same id.
      const d = cleanDesign(action.design);
      const named = checkText(d.name, { max: NAME_MAX });
      const exists = d.id !== null && state.designs.some((x) => x.id === d.id);
      if (!exists && state.designs.length >= B.designsMax) return state;
      const others = state.designs.filter((x) => x.id !== d.id);
      const name = named.ok && !others.some((x) => x.name === named.text) ? named.text : freeDesignName(others, named.ok ? named.text : '');
      if (exists) {
        s = { ...state, designs: state.designs.map((x) => (x.id === d.id ? { ...d, name } : x)) };
      } else {
        const id = state.designSeq + 1;
        s = { ...state, designSeq: id, designs: [...state.designs, { ...d, id, name }] };
      }
      break;
    }
    case 'deleteDesign':
      if (!state.designs.some((x) => x.id === action.id)) return state;
      s = { ...state, designs: state.designs.filter((x) => x.id !== action.id), draft: state.draft && state.draft.id === action.id ? { ...state.draft, id: null } : state.draft };
      break;
    case 'setDraft': {
      const d = action.design ? cleanDesign(action.design) : null;
      if (JSON.stringify(d) === JSON.stringify(state.draft)) return state;
      s = { ...state, draft: d };
      break;
    }
    case 'launchModel':
      s = launchModel(state, action.design, action.price);
      if (s === state) return state;
      // The very first car on sale starts the clock: from here, the weeks bring the orders in.
      if (!state.models.length) s = { ...s, paused: false };
      break;
    // ---------- The Test Track ----------
    case 'buildPrototype':
      if (untooled(state, cleanDesign(action.design))) return state;
      s = buildPrototype(state, action.design, cleanPrice(action.price, carStats(cleanDesign(action.design), statsCtx(state)).numbers.cost), addNews);
      if (s === state) return state;
      break;
    case 'runTests':
      s = runTests(state, action.tests);
      if (s === state) return state;
      break;
    case 'fixFault':
      s = fixFault(state, action.fault);
      if (s === state) return state;
      break;
    case 'setPrototypePrice': {
      if (!state.prototype) return state;
      const price = cleanPrice(action.price, carStats(state.prototype.design, statsCtx(state)).numbers.cost);
      if (price === null || price === state.prototype.price) return state;
      s = { ...state, prototype: { ...state.prototype, price } };
      break;
    }
    case 'scrapPrototype':
      s = scrapPrototype(state, addNews);
      if (s === state) return state;
      break;
    case 'launchPrototype':
      s = launchPrototype(state, launchModel, addNews);
      if (s === state) return state;
      break;
    case 'closeReview':
      if (state.pendingReview === null) return state;
      s = { ...state, pendingReview: null };
      break;
    case 'setPrice':
      s = patchModel(state, action.id, (m) => {
        const price = cleanPrice(action.price, carStats(m.design, statsCtx(state)).numbers.cost);
        return price === null || price === m.price ? m : { ...m, price };
      });
      if (s === state) return state;
      break;
    case 'setOnSale':
      if (action.onSale && modelsOnSale(state) >= modelsMax(state)) return state;
      s = patchModel(state, action.id, (m) => (m.onSale === !!action.onSale ? m : { ...m, onSale: !!action.onSale, queue: action.onSale ? m.queue : [] }));
      if (s === state) return state;
      if (!action.onSale) s = clearModel(s, action.id, addNews);
      break;
    // ---------- The factory ----------
    case 'buyLine':
      s = buyLine(state, addNews);
      if (s === state) return state;
      break;
    case 'setLineModel':
      s = setLineModel(state, action.line, action.model, addNews);
      if (s === state) return state;
      break;
    case 'setLineTarget':
      s = setLineTarget(state, action.line, Number(action.target));
      if (s === state) return state;
      break;
    case 'changeStation':
      s = changeStation(state, action.line, action.station, action.what, addNews);
      if (s === state) return state;
      break;
    case 'trainLine':
      s = trainLine(state, action.line);
      if (s === state) return state;
      break;
    case 'orderParts':
      s = orderParts(state, action.line, action.slot == null ? null : action.slot, Number(action.count));
      if (s === state) return state;
      break;
    case 'setAutoReorder':
      s = setAutoReorder(state, action.line, action.on);
      if (s === state) return state;
      break;
    case 'buyUpgrade': {
      const info = upgradeInfo(state, action.id === 'tools' ? 'tools' : 'helper');
      if (info.owned || !info.ready || state.cash < info.cost) return state;
      s = { ...state, cash: state.cash - info.cost, garage: { ...state.garage, [action.id === 'tools' ? 'tools' : 'helper']: true }, weekSpend: { ...state.weekSpend, other: state.weekSpend.other + info.cost } };
      s = addNews(s, 'good', action.id === 'tools' ? 'bought_tools' : 'hired_helper');
      break;
    }
    case 'buyFlyers':
      if (state.flyers.weeksLeft > 0 || state.cash < B.flyers.cost) return state;
      s = { ...state, cash: state.cash - B.flyers.cost, flyers: { weeksLeft: B.flyers.weeks }, weekSpend: { ...state.weekSpend, marketing: state.weekSpend.marketing + B.flyers.cost } };
      s = addNews(s, 'info', 'flyers_out');
      break;
    case 'saveEngine': {
      // Tooling up a new engine, or a cheaper variant of one the brand already makes.
      if (state.level < B.engine.unlockLevel || state.engines.length >= B.engine.enginesMax) return state;
      const e = cleanEngine({ ...action.engine, id: null, tech: state.tech });
      // Hybrid and electric units need the Electric research (and the brand level it asks for).
      if ((e.kind === 'hybrid' && !statsCtx(state).bonus.hybrid) || (e.kind === 'electric' && !statsCtx(state).bonus.electric)) return state;
      const tool = toolingFor(e, state.engines);
      if (state.cash < tool.cost) return state;
      const named = checkText(e.name, { max: NAME_MAX });
      const id = state.engineSeq + 1;
      const name = freeDesignName(state.engines, named.ok ? named.text : 'Engine');
      const engine = { ...e, id, name, familyId: tool.variantOf ? tool.variantOf.familyId : id };
      s = { ...state, engineSeq: id, engines: [...state.engines, engine], cash: state.cash - tool.cost, weekSpend: { ...state.weekSpend, other: state.weekSpend.other + tool.cost } };
      s = addNews(s, 'good', tool.variantOf ? 'engine_variant' : 'engine_tooled', { engine: name });
      break;
    }
    case 'renameEngine': {
      const named = checkText(action.name, { max: NAME_MAX });
      const e = state.engines.find((x) => x.id === action.id);
      if (!e || !named.ok || named.text === e.name || state.engines.some((x) => x.name === named.text)) return state;
      s = { ...state, engines: state.engines.map((x) => (x.id === action.id ? { ...x, name: named.text } : x)) };
      break;
    }
    case 'deleteEngine':
      if (!state.engines.some((x) => x.id === action.id)) return state;
      s = { ...state, engines: state.engines.filter((x) => x.id !== action.id) };
      break;
    case 'closeReport':
      if (!state.report) return state;
      s = { ...state, report: null };
      break;
    case 'skipGuide':
      if (state.guide === 'done') return state;
      s = { ...state, guide: 'done' };
      break;
    // ---------- The guided first factory run and first prototype (Level 2) ----------
    case 'tourNext':
      s = tourNext(state, action.from);
      if (s === state) return state;
      break;
    case 'skipTour':
      if (state.tour === 'done') return state;
      s = { ...state, tour: 'done' };
      break;
    case 'debugSetTour':
      if (!TOUR_STEPS.includes(action.step) || action.step === state.tour) return state;
      s = { ...state, tour: action.step };
      break;
    case 'debugSetStat':
      if (!STAT_KEYS.includes(action.key) || !Number.isFinite(action.value)) return state;
      s = { ...state, stats: { ...state.stats, [action.key]: Math.max(0, Math.round(action.value)) } };
      break;
    case 'debugOpenEvent':
      if (state.events.open || !EVENT_IDS.includes(action.id)) return state;
      if (action.id === 'recall' && !state.models.length) return state;
      s = { ...state, events: { ...state.events, open: action.id === 'recall' ? { id: 'recall', week: state.week, model: state.models[0].id } : { id: action.id, week: state.week } } };
      break;
    case 'debugSetResearch': {
      const tier = Math.max(0, Math.min(5, Math.round(action.tier)));
      if (!(action.branch in state.research.done) || !Number.isFinite(tier)) return state;
      const p = state.research.project;
      s = { ...state, research: { done: { ...state.research.done, [action.branch]: tier }, project: p && p.branch === action.branch ? null : p } };
      break;
    }
    case 'debugOrderOffer': {
      // Test tools: a special order now. With `fit`, its brief is one that model meets.
      if (state.level < B.orders.level || state.orders.offers.length >= B.orders.offersMax) return state;
      let [offer] = makeOffer(state, seedFrom(state.week * 7 + 101 + state.orders.seq));
      const m = Number.isInteger(action.fit) ? state.models.find((x) => x.id === action.fit) : null;
      if (m) {
        const st = carStats(m.design, statsCtx(state));
        offer = { ...offer, body: null, needs: offer.needs.map(([r]) => [r, Math.max(30, Math.round(st.ratings[r]) - 5)]) };
      }
      s = { ...state, orders: { ...state.orders, offers: [...state.orders.offers, offer], seq: offer.id } };
      break;
    }
    case 'debugSetFlag':
      if (!FLAG_KEYS.includes(action.key)) return state;
      s = { ...state, flags: { ...state.flags, [action.key]: !!action.value } };
      break;
    case 'debugAddCash':
      if (!Number.isFinite(action.amount)) return state;
      s = { ...state, cash: state.cash + Math.round(action.amount) };
      break;
    case 'debugSetLevel': {
      const level = Math.max(1, Math.min(B.maxLevel, Math.round(action.level)));
      if (!Number.isFinite(level) || level === state.level) return state;
      s = { ...state, level, speed: allowedSpeed({ ...state, level }, state.speed) ? state.speed : 1 };
      // A test jump past Level 1 skips the Level 2 walk-through (the test tools' tourReady sets it up).
      if (level >= 2 && s.tour !== 'done') s = { ...s, tour: 'done' };
      s = addNews(s, 'info', 'debug_level', { level });
      break;
    }
    default:
      return state;
  }
  let out = nextTour(nextGuide(applyGoals(s, addNews)));
  // Level 5 is the win: the Legend ceremony is due, and the endless challenges begin.
  const legendNow = out.level >= B.maxLevel && out.legend.week === null;
  if (legendNow) out = becomeLegend(out);
  // A launch, a purchase or becoming a Legend can earn a trophy at once; everything else is checked at the week's end.
  if (legendNow || ['launchModel', 'launchPrototype', 'buyUpgrade', 'buyBuilding', 'acceptOrder'].includes(action.type)) out = checkTrophies(out, addNews);
  if (state.level < B.rivals.activeLevel && out.level >= B.rivals.activeLevel) out = addNews(out, 'bad', 'rivals_notice');
  return out;
}
