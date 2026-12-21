// The game state: how a new game starts and what a valid state looks like. Pure, no DOM.
import { BALANCE as B } from '../data/balance.js';
import { PALETTE, paletteHex } from '../data/palette.js';
import { BRAND_NAMES, NAME_MAX, SLOGAN_MAX } from '../data/names.js';
import { FOCUS_IDS } from '../data/focus.js';
import { STAT_KEYS, FLAG_KEYS } from '../data/goals.js';
import { nextInt, pick, seedFrom } from './rng.js';
import { randomLogo, validateLogo } from './logo.js';
import { newMeters, validateMeters } from './meters.js';
import { validateDesign } from './car.js';
import { BUYER_GROUPS } from '../data/buyers.js';
import { validateEngine } from './engine.js';
import { newFactory, validateFactory } from './factory.js';
import { validatePrototype, validateReview } from './track.js';
import { newMoney, validateMoney } from './money.js';
import { newSuppliers, validateSuppliers } from './suppliers.js';
import { newResearch, validateResearch } from './research.js';
import { newMarketing, validateMarketing } from './marketing.js';
import { newStaff, validateStaff } from './staff.js';
import { newRegions, validateRegions, validOrder } from './regions.js';
import { newRivals, validateRivals } from './rivals.js';
import { newMaterials, validateMaterials } from './materials.js';
import { newEvents, validateEvents } from './events.js';
import { newLevel4, validateLevel4 } from './level4.js';
import { newLegend, validateLegend } from './legend.js';
import { newTargets, validateTargets } from './targets.js';
import { newOrders, validateOrders } from './orders.js';
import { newBuildings, validateBuildings } from './buildings.js';
import { newTrophies, validateTrophies } from './trophies.js';
import { TOUR_STEPS } from './tour.js';

export const GUIDE_STEPS = ['design', 'price', 'sell', 'brand', 'done'];
export const emptyYear = () => ({ sold: 0, income: 0, costs: 0, byModel: {} });

export const GAME_VERSION = 21;

export function createNewGame(seedValue) {
  const seed = seedFrom(seedValue);
  let rng = seed;
  let name; let logo; let colours;
  [name, rng] = pick(rng, BRAND_NAMES);
  [logo, colours, rng] = randomLogo(rng, name);
  let gap;
  [gap, rng] = nextInt(rng, B.flavourGapMax - B.flavourGapMin + 1);

  return {
    seed,
    rng,
    week: 0,
    level: 1,
    cash: B.startCash,
    speed: 1,
    paused: true,          // a new game waits for the player; time starts when the first car goes on sale
    brand: { name, slogan: '', logo, colours, focus: [], foundedWeek: 0, lastFocusSwapWeek: null },
    meters: newMeters(),
    stats: Object.fromEntries(STAT_KEYS.map((k) => [k, 0])),
    flags: Object.fromEntries(FLAG_KEYS.map((k) => [k, false])),
    goalsDone: {},
    news: [{ id: 1, week: 0, kind: 'info', key: 'welcome', params: { brand: name } }],
    newsSeq: 1,
    nextFlavourWeek: B.flavourGapMin + gap,
    history: [],
    designs: [],
    designSeq: 0,
    draft: null,
    models: [],
    modelSeq: 0,
    garage: { tools: false, helper: false },
    flyers: { weeksLeft: 0 },
    ledger: { weeks: [], months: [] },
    year: emptyYear(),
    weekSpend: { marketing: 0, other: 0 },
    report: null,
    guide: 'design',
    tour: 'wait',          // the guided first factory run and first prototype, which starts at Level 2
    cashWarned: false,
    engines: [],
    engineSeq: 0,
    tech: B.engine.startTech,
    factory: newFactory(),
    prototype: null,       // the car on the Test Track, if there is one
    pendingReview: null,   // the model whose launch and review the player has not seen yet
    money: newMoney(),     // the overdraft, rescue deals and investors' shares
    suppliers: newSuppliers(), // spend and contracts with each supplier
    research: newResearch(), // tiers done in each branch, and the project in the lab
    marketing: newMarketing(), // ad campaigns running, and claims the press remembers
    staff: newStaff(),     // the four teams and the star hires
    regions: newRegions(), // dealerships, and cars sold in each region
    rivals: newRivals(seed), // price wars, rival launches and the Brand Rankings
    materials: newMaterials(), // market prices, stock bought ahead, in-house parts tooled
    events: newEvents(),   // the next random event, the one waiting for a choice, and those seen
    level4: newLevel4(),   // motorsport, the auto show, awards, the standards board's rules, recalls
    legend: newLegend(),   // when the brand became a legend, and the endless challenges after
    targets: newTargets(), // this month's targets and the streak
    orders: newOrders(),   // special orders: offers waiting, the one being delivered, and how many were done
    buildings: newBuildings(), // the level of each company building (0 = not built)
    trophies: newTrophies(), // the trophy cabinet: the week each trophy was earned
  };
}

export function dateOf(week) {
  return {
    year: Math.floor(week / B.weeksPerYear) + 1,
    month: Math.floor((week % B.weeksPerYear) / B.weeksPerMonth) + 1,
    week: (week % B.weeksPerMonth) + 1,
  };
}

// Returns a list of problems. An empty list means the state is valid.
export function validateState(s) {
  const p = [];
  const isInt = (v) => Number.isInteger(v);
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  if (!s || typeof s !== 'object') return ['state is not an object'];
  if (!isInt(s.seed)) p.push('seed');
  if (!isInt(s.rng)) p.push('rng');
  if (!isInt(s.week) || s.week < 0) p.push('week');
  if (!isInt(s.level) || s.level < 1 || s.level > B.maxLevel) p.push('level');
  if (!isNum(s.cash)) p.push('cash');
  if (!B.speeds.includes(s.speed)) p.push('speed');
  if (typeof s.paused !== 'boolean') p.push('paused');
  const b = s.brand;
  if (!b || typeof b.name !== 'string' || !b.name.length || b.name.length > NAME_MAX) p.push('brand.name');
  else {
    if (validateLogo(b.logo).length) p.push('brand.logo');
    if (!Array.isArray(b.colours) || b.colours.length !== 2 || b.colours[0] === b.colours[1]
      || !b.colours.every((id) => PALETTE.some((c) => c.id === id))) p.push('brand.colours');
    if (typeof b.slogan !== 'string' || b.slogan.length > SLOGAN_MAX) p.push('brand.slogan');
    if (!Array.isArray(b.focus) || ![0, 2].includes(b.focus.length) || !b.focus.every((f) => FOCUS_IDS.includes(f))
      || (b.focus.length === 2 && b.focus[0] === b.focus[1])) p.push('brand.focus');
    if (!isInt(b.foundedWeek)) p.push('brand.foundedWeek');
    if (b.lastFocusSwapWeek !== null && !isInt(b.lastFocusSwapWeek)) p.push('brand.lastFocusSwapWeek');
  }
  if (!s.stats || !STAT_KEYS.every((k) => isNum(s.stats[k]))) p.push('stats');
  if (!s.flags || !FLAG_KEYS.every((k) => typeof s.flags[k] === 'boolean')) p.push('flags');
  if (!validateMeters(s.meters)) p.push('meters');
  if (!s.goalsDone || typeof s.goalsDone !== 'object') p.push('goalsDone');
  if (!Array.isArray(s.news) || s.news.length > B.newsMax
    || !s.news.every((n) => isInt(n.id) && isInt(n.week) && typeof n.key === 'string')) p.push('news');
  if (!isInt(s.newsSeq)) p.push('newsSeq');
  if (!isInt(s.nextFlavourWeek)) p.push('nextFlavourWeek');
  if (!Array.isArray(s.history) || s.history.length > B.historyMaxYears) p.push('history');
  if (!Array.isArray(s.designs) || s.designs.length > B.designsMax
    || !s.designs.every((d) => isInt(d.id) && d.name && validateDesign(d).length === 0)
    || new Set(s.designs.map((d) => d.id)).size !== s.designs.length) p.push('designs');
  if (!isInt(s.designSeq)) p.push('designSeq');
  if (s.draft !== null && validateDesign(s.draft).length) p.push('draft');
  if (!Array.isArray(s.models) || !s.models.every((m) => isInt(m.id) && typeof m.name === 'string' && m.name && validateDesign(m.design).length === 0
    && isInt(m.price) && m.price > 0 && typeof m.onSale === 'boolean' && isInt(m.sold) && isNum(m.revenue) && isInt(m.launchedWeek) && isInt(m.lastBuiltWeek)
    && Array.isArray(m.queue) && m.queue.length <= 40 && m.queue.every(validOrder)
    && isNum(m.hiddenFaults) && m.hiddenFaults >= 0 && m.hiddenFaults <= 1
    && (m.review === null || validateReview(m.review)))) p.push('models');
  if (!isInt(s.modelSeq)) p.push('modelSeq');
  if (!s.garage || typeof s.garage.tools !== 'boolean' || typeof s.garage.helper !== 'boolean') p.push('garage');
  if (!s.flyers || !isInt(s.flyers.weeksLeft) || s.flyers.weeksLeft < 0) p.push('flyers');
  if (!s.ledger || !Array.isArray(s.ledger.weeks) || !Array.isArray(s.ledger.months) || s.ledger.weeks.length > B.ledgerWeeks || s.ledger.months.length > B.ledgerMonths) p.push('ledger');
  if (!s.year || !isInt(s.year.sold) || !isNum(s.year.income) || !isNum(s.year.costs) || typeof s.year.byModel !== 'object') p.push('year');
  if (!s.weekSpend || !isNum(s.weekSpend.marketing) || !isNum(s.weekSpend.other)) p.push('weekSpend');
  if (s.report !== null && (typeof s.report !== 'object' || !isInt(s.report.year))) p.push('report');
  if (!GUIDE_STEPS.includes(s.guide)) p.push('guide');
  if (!TOUR_STEPS.includes(s.tour)) p.push('tour');
  if (typeof s.cashWarned !== 'boolean') p.push('cashWarned');
  if (!Array.isArray(s.engines) || s.engines.length > B.engine.enginesMax || !s.engines.every((e) => isInt(e.id) && e.name && isInt(e.familyId) && validateEngine(e).length === 0)) p.push('engines');
  if (!isInt(s.engineSeq)) p.push('engineSeq');
  if (!isInt(s.tech) || s.tech < 1) p.push('tech');
  if (!Array.isArray(s.models) || !validateFactory(s.factory, s.models)) p.push('factory');
  if (!validatePrototype(s.prototype)) p.push('prototype');
  if (!validateMoney(s.money)) p.push('money');
  if (!validateSuppliers(s.suppliers)) p.push('suppliers');
  if (!validateResearch(s.research)) p.push('research');
  if (!validateMarketing(s.marketing)) p.push('marketing');
  if (!validateStaff(s.staff)) p.push('staff');
  if (!validateRegions(s.regions)) p.push('regions');
  if (!validateRivals(s.rivals)) p.push('rivals');
  if (!validateMaterials(s.materials)) p.push('materials');
  if (!validateEvents(s.events)) p.push('events');
  if (!validateLevel4(s.level4)) p.push('level4');
  if (!validateLegend(s.legend)) p.push('legend');
  if (!validateTargets(s.targets)) p.push('targets');
  if (!validateOrders(s.orders)) p.push('orders');
  if (!validateBuildings(s.buildings)) p.push('buildings');
  if (!validateTrophies(s.trophies)) p.push('trophies');
  if (s.orders && s.orders.active && Array.isArray(s.models) && !s.models.some((m) => m.id === s.orders.active.model)) p.push('orders.model');
  if (s.pendingReview !== null && !(Array.isArray(s.models) && s.models.some((m) => m.id === s.pendingReview && m.review))) p.push('pendingReview');
  return p;
}

export function brandHexes(state) {
  return state.brand.colours.map(paletteHex);
}
