// Bots that play Level 1 through the same actions the interface sends.
//   node tests/bot.js          prints how a sensible and a careless player get on
// tests/run.js imports playLevel1 to keep the balance honest.
import { BALANCE as B } from '../js/data/balance.js';
import { createNewGame } from '../js/sim/state.js';
import { reduce, upgradeInfo, garageCapacity } from '../js/sim/reduce.js';
import { carStats, newDesign } from '../js/sim/car.js';
import { suggestPrice, monthlyDemand } from '../js/sim/market.js';
import { fileURLToPath } from 'node:url';

const act = (s, type, extra = {}) => reduce(s, { type, ...extra });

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
    s = act(s, 'tick');
    if (s.report) s = act(s, 'closeReport');
    lowest = Math.min(lowest, s.cash);
    if (s.week % 4 === 0) cash.push(s.cash);
  }
  return { kind, seed, weeks: s.week, reached: s.level >= 2, sold: s.stats.carsSold, cash: s.cash, lowest, cashByMonth: cash, state: s };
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
}
