// The engine model: what an engine design is, what it puts out, what it costs, and why. Pure.
import { BALANCE } from '../data/balance.js';
import { NAME_MAX } from '../data/names.js';
import { PARTS } from '../data/parts.js';

const E = BALANCE.engine;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const round1 = (v) => Math.round(v * 10) / 10;

export const FUELS = ['petrol', 'diesel'];
export const INDUCTIONS = ['none', 'turbo', 'super'];
export const BLOCKS = ['iron', 'alu'];
export const KINDS = ['engine', 'hybrid', 'electric'];

export function layoutsFor(cylinders) {
  if (cylinders === 6) return ['inline', 'vee'];
  return cylinders >= 8 ? ['vee'] : ['inline'];
}

export function newEngine(tech = E.startTech) {
  return { id: null, name: '', familyId: null, kind: 'engine', fuel: 'petrol', cylinders: 4, layout: 'inline', size: 0.3, induction: 'none', block: 'iron', tune: 0.4, quality: 0.5, motor: 0.3, battery: 0.4, charge: 0.3, pack: 0.3, tech };
}

// Makes any engine design safe to use.
export function cleanEngine(input) {
  const d = input || {};
  const base = newEngine();
  const unit = (v, fallback) => Math.round(clamp(Number.isFinite(v) ? v : fallback, 0, 1) * 1000) / 1000;
  const cylinders = E.cylinders.includes(d.cylinders) ? d.cylinders : 4;
  const layouts = layoutsFor(cylinders);
  return {
    id: Number.isInteger(d.id) ? d.id : null,
    name: typeof d.name === 'string' ? d.name.slice(0, NAME_MAX) : '',
    familyId: Number.isInteger(d.familyId) ? d.familyId : null,
    kind: KINDS.includes(d.kind) ? d.kind : 'engine',
    fuel: FUELS.includes(d.fuel) ? d.fuel : 'petrol',
    cylinders,
    layout: layouts.includes(d.layout) ? d.layout : layouts[0],
    size: unit(d.size, base.size),
    induction: INDUCTIONS.includes(d.induction) ? d.induction : 'none',
    block: BLOCKS.includes(d.block) ? d.block : 'iron',
    tune: unit(d.tune, base.tune),
    quality: unit(d.quality, base.quality),
    motor: unit(d.motor, base.motor), battery: unit(d.battery, base.battery), charge: unit(d.charge, base.charge), pack: unit(d.pack, base.pack),
    tech: Number.isInteger(d.tech) ? clamp(d.tech, 1, 9) : E.startTech,
  };
}
export const validateEngine = (d) => (d && JSON.stringify(cleanEngine(d)) === JSON.stringify(d) ? [] : ['engine']);

export const litres = (d) => { const [lo, hi] = E.sizeRange[d.cylinders]; return Math.round(lerp(lo, hi, d.size) * 10) / 10; };
export const familyKey = (d) => (d.kind === 'electric' ? 'electric' : `${d.kind}|${d.fuel}|${d.layout}|${d.cylinders}|${d.block}`);
// Which recorded engine loop suits this engine.
export function soundSlot(d) {
  if (d.kind === 'electric') return 'engine_electric';
  if (d.fuel === 'diesel') return 'engine_diesel';
  return { 3: 'engine_i3', 4: 'engine_i4', 6: 'engine_six', 8: 'engine_v8', 12: 'engine_v12' }[d.cylinders];
}
const smoothKey = (d) => `${d.layout === 'vee' ? 'v' : 'i'}${d.cylinders}`;

function combustion(d) {
  const size = litres(d);
  const wanted = (E.specBase[d.fuel] + E.specTune[d.fuel] * d.tune) * E.boost[d.induction];
  const cap = E.techSpecBase + E.techSpecStep * (d.tech - 1);
  const spec = Math.min(wanted, cap);
  const power = size * spec * (1 + E.cylinderBreathing * (d.cylinders - 4));
  const torque = size * (E.torquePerLitre + E.torqueEconomy * (1 - d.tune)) * (d.fuel === 'diesel' ? E.torqueDiesel : 1) * E.torqueBoost[d.induction];
  const weight = (E.weightBase + E.weightPerLitre * size + E.weightPerCylinder * d.cylinders) * E.blockWeight[d.block] * (d.layout === 'vee' ? E.veeWeight : 1) + E.boostWeight[d.induction];

  // Stress: how hard each litre is being worked, against what this tech level does comfortably.
  const comfortable = E.comfortSpecBase + E.comfortSpecStep * (d.tech - 1);
  const perCylinder = size / d.cylinders;
  const stress = (spec / comfortable) * (1 + Math.max(0, perCylinder - E.bigCylinder) * E.bigCylinderStress) * (d.fuel === 'diesel' ? E.dieselStress : 1);
  const why = { reliability: [], smoothness: [] };
  const note = (list, id, amount) => { if (Math.abs(amount) >= 1) list.push({ id, amount: round1(amount) }); };
  const stressCost = -Math.max(0, stress - E.stressFree) * E.stressCost;
  note(why.reliability, 'quality', E.reliabilityQuality * (d.quality - 0.5));
  note(why.reliability, 'stress', stressCost);
  note(why.reliability, d.induction, E.boostReliability[d.induction]);
  note(why.reliability, 'alu', d.block === 'alu' ? E.aluReliability : 0);
  const reliability = clamp(E.reliabilityBase + E.reliabilityQuality * (d.quality - 0.5) + stressCost + E.boostReliability[d.induction] + (d.block === 'alu' ? E.aluReliability : 0), 5, 98);

  const smoothBase = E.smooth[smoothKey(d)];
  note(why.smoothness, `layout_${smoothKey(d)}`, smoothBase - E.smooth.i4);
  note(why.smoothness, 'diesel', d.fuel === 'diesel' ? E.smoothDiesel : 0);
  note(why.smoothness, 'quality', E.smoothQuality * (d.quality - 0.5));
  note(why.smoothness, 'tune', E.smoothTune * (d.tune - 0.4));
  const smoothness = clamp(smoothBase + (d.fuel === 'diesel' ? E.smoothDiesel : 0) + E.smoothQuality * (d.quality - 0.5) + E.smoothTune * (d.tune - 0.4), 5, 99);

  const thirst = (E.thirstBase + E.thirstPerLitre * size + E.thirstPerCylinder * d.cylinders) * (E.thirstTuneBase + E.thirstTune * d.tune)
    * (d.fuel === 'diesel' ? E.thirstDiesel : 1) * E.thirstBoost[d.induction] * (1 - E.thirstTech * (d.tech - 1));

  const materials = weight * E.materialPerKg[d.block] + E.chipsCost;
  const unitCost = materials + E.labourBase + E.labourPerCylinder * d.cylinders + d.quality * (E.qualityCost + E.qualityPerCylinder * d.cylinders) + E.boostCost[d.induction];
  const tooling = E.toolingBase + E.toolingPerCylinder * d.cylinders + E.toolingPerLitre * size + (d.induction === 'none' ? 0 : E.toolingBoost) + E.toolingQuality * d.quality;

  let bulk = d.layout === 'vee' ? { 6: 3, 8: 4, 12: 5 }[d.cylinders] : { 3: 1, 4: 2, 6: 4 }[d.cylinders];
  if (d.cylinders === 4 && size > 2.2) bulk = 3;
  if (d.cylinders === 8 && size > 5.4) bulk = 5;
  const redline = E.redline[d.fuel] + (d.fuel === 'petrol' ? E.redlineTune * d.tune : 300 * d.tune);
  return { size, spec, wanted, cap, capped: wanted > cap + 0.01, power, torque, weight, stress, reliability, smoothness, thirst, materials, unitCost, tooling, bulk, redline, why };
}

/**
 * Everything about an engine design.
 * power kW, torque Nm, weight kg, thirst L/100 km (in an ordinary car), reliability and smoothness 0-100,
 * unitCost and materials per engine, tooling (one-off, for a brand new design), bulk 1-5 (what bodies it fits).
 */
export function engineStats(designIn) {
  const d = cleanEngine(designIn);
  if (d.kind === 'electric') {
    const power = lerp(...E.motorRange, d.motor);
    const battery = lerp(...E.batteryRange, d.battery);
    const charge = lerp(...E.chargeRange, d.charge);
    const weight = E.motorWeightBase + power * E.motorWeightPerKw + battery * E.batteryWeightPerKwh;
    const materials = battery * E.cellCostPerKwh;
    return {
      kind: 'electric', power: Math.round(power), torque: Math.round(power * E.motorTorque), weight: Math.round(weight), battery: Math.round(battery), charge: Math.round(charge),
      range: Math.round(battery / E.kwhPerKm), chargeMinutes: Math.round((battery * 0.7 / charge) * 60), thirst: 0, reliability: 90, smoothness: 99,
      materials: Math.round(materials), unitCost: Math.round(materials + power * E.motorCostPerKw + charge * E.chargerCostPerKw), tooling: Math.round(E.electricTooling + power * E.electricToolingPerKw),
      bulk: 2, stress: 0, redline: 12000, capped: false, why: { reliability: [], smoothness: [] },
    };
  }
  const c = combustion(d);
  let { power, torque, weight, thirst, unitCost, tooling, materials } = c;
  let pack = 0;
  if (d.kind === 'hybrid') {
    pack = lerp(...E.packRange, d.pack);
    power += pack * E.hybridKwPerKwh;
    torque += pack * E.hybridKwPerKwh * 1.8;
    weight += pack * E.batteryWeightPerKwh + 30;
    thirst *= Math.max(0.35, 1 - pack * E.hybridThirstCut);
    materials += pack * E.cellCostPerKwh;
    unitCost += pack * E.cellCostPerKwh + 400;
    tooling += E.hybridToolingExtra;
  }
  return {
    kind: d.kind, size: c.size, power: Math.round(power), torque: Math.round(torque), weight: Math.round(weight), thirst: round1(thirst),
    reliability: Math.round(c.reliability - (d.kind === 'hybrid' ? 3 : 0)), smoothness: Math.round(c.smoothness + (d.kind === 'hybrid' ? 6 : 0)),
    materials: Math.round(materials), unitCost: Math.round(unitCost / 10) * 10, tooling: Math.round(tooling / 100) * 100, bulk: c.bulk + (d.kind === 'hybrid' && c.bulk < 5 ? 1 : 0),
    stress: Math.round(c.stress * 100) / 100, spec: round1(c.spec), cap: c.cap, capped: c.capped, redline: Math.round(c.redline / 100) * 100, pack: Math.round(pack), why: c.why,
  };
}

// What it costs to tool up this design: less if the brand already makes an engine of the same family.
export function toolingFor(design, engines) {
  const d = cleanEngine(design);
  const full = engineStats(d).tooling;
  const kin = engines.find((e) => familyKey(e) === familyKey(d) && Math.abs(litres(e) - litres(d)) <= litres(e) * E.variantSizeGap);
  return kin ? { cost: Math.round((full * E.variantShare) / 100) * 100, variantOf: kin, full } : { cost: full, variantOf: null, full };
}

// The dyno curve: [{ rpm, power kW, torque Nm }] from idle to the red line.
export function dynoCurve(designIn, steps = 24) {
  const d = cleanEngine(designIn);
  const s = engineStats(d);
  const points = [];
  const idle = d.kind === 'electric' ? 0 : 900;
  for (let i = 0; i <= steps; i += 1) {
    const x = i / steps;
    const rpm = idle + (s.redline - idle) * x;
    let shape;
    if (d.kind === 'electric') shape = x < 0.35 ? 1 : 0.35 / x;                              // flat, then fading
    else if (d.induction !== 'none' || d.fuel === 'diesel') shape = x < 0.22 ? 0.55 + x * 2 : x < 0.68 ? 1 : 1 - (x - 0.68) * 1.1; // a plateau
    else { const peak = 0.5 + d.tune * 0.22; shape = 1 - ((x - peak) / 0.95) ** 2 * 1.5; }  // a hill
    points.push({ rpm, shape: Math.max(0.2, shape) });
  }
  // Scale so the peaks match the engine's figures.
  const maxT = Math.max(...points.map((p) => p.shape));
  const maxP = Math.max(...points.map((p) => p.shape * p.rpm));
  return points.map((p) => ({ rpm: Math.round(p.rpm), torque: Math.round((p.shape / maxT) * s.torque), power: Math.round(((p.shape * p.rpm) / (maxP || 1)) * s.power) }));
}

// The engine's biggest weakness, as { id, value } for the coach's one sentence.
export function coachTip(designIn) {
  const d = cleanEngine(designIn);
  const s = engineStats(d);
  if (d.kind === 'electric') return s.range < 220 ? { id: 'range', value: s.range } : s.chargeMinutes > 60 ? { id: 'charge', value: s.chargeMinutes } : { id: 'balanced' };
  const alu = engineStats({ ...d, block: 'alu' });
  const turbo = engineStats({ ...d, induction: 'turbo' });
  const issues = [
    { id: 'stressed', score: (62 - s.reliability) * 1.4 },
    { id: 'thirsty', score: (s.thirst - 10) * 5 },
    { id: 'heavy', score: d.block === 'iron' ? (s.weight - 190) * 0.25 : 0, value: s.weight - alu.weight },
    { id: 'rough', score: (45 - s.smoothness) * 1.2 },
    { id: 'gentle', score: d.induction === 'none' ? (48 - s.spec) * 1.1 : 0, value: turbo.power - s.power },
    { id: 'dear', score: (s.unitCost - 2600) / 60 },
  ].sort((a, b) => b.score - a.score);
  return issues[0].score > 4 ? issues[0] : { id: 'balanced' };
}

// Turns a saved engine into a part the car model understands.
export function enginePart(engineIn) {
  const d = cleanEngine(engineIn);
  const s = engineStats(d);
  const fx = {};
  const add = (r, v) => { const n = Math.round(v); if (n) fx[r] = n; };
  add('comfort', (s.smoothness - 50) / 5);
  add('reliability', (s.reliability - 62) / 1.6);
  add('style', d.cylinders >= 12 ? 5 : d.cylinders >= 8 ? 3 : 0);
  if (d.kind === 'electric') {
    // An electric unit: no fuel, so its thirst stands in for how little energy it uses. Its cells come from Velloran.
    return { id: 'own', slot: 'powertrain', tier: 3, level: E.unlockLevel, supplier: 'velloran', own: true, kind: 'electric', cells: true, name: d.name, cost: s.unitCost, weight: s.weight, fx: { comfort: 6, reliability: 4 }, kw: s.power, nm: s.torque, bulk: 2, thirst: 1.6, fuel: 'electric', range: s.range };
  }
  const hybrid = d.kind === 'hybrid';
  return { id: 'own', slot: 'powertrain', tier: 3, level: E.unlockLevel, supplier: hybrid ? 'velloran' : null, own: true, kind: d.kind, cells: hybrid, name: d.name, cost: s.unitCost, weight: s.weight, fx, kw: s.power, nm: s.torque, bulk: s.bulk, thirst: Math.max(1.5, s.thirst), fuel: d.fuel };
}

// Make or buy: the cheapest supplier engine with at least most of this power, and when in-house pays off.
export function makeOrBuy(designIn, engines, level, carsPerMonth) {
  const d = cleanEngine(designIn);
  const s = engineStats(d);
  const tooling = toolingFor(d, engines).cost;
  const rivals = PARTS.filter((p) => p.slot === 'powertrain' && p.level <= level && p.kw >= s.power * 0.85).sort((a, b) => a.cost - b.cost);
  const rival = rivals[0] || PARTS.filter((p) => p.slot === 'powertrain' && p.level <= level).sort((a, b) => b.kw - a.kw)[0];
  const saving = rival.cost - s.unitCost;
  const cars = saving > 0 ? Math.ceil(tooling / saving) : null;
  return { rival, saving, tooling, cars, months: cars !== null && carsPerMonth > 0 ? Math.ceil(cars / carsPerMonth) : null, matched: rivals.length > 0 };
}
