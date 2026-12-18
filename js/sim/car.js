// The car model: what a design is, what it weighs and costs, its eight ratings and
// real-feeling numbers, why each rating is what it is, and which combinations do not work. Pure.
import { BALANCE } from '../data/balance.js';
import { BODIES, bodyById, shapeValues, presetShape, SHAPE_KEYS, NEUTRAL } from '../data/bodies.js';
import { SLOTS, PARTS, partById, partsForSlot, refPart, RATINGS } from '../data/parts.js';
import { STYLING, STYLING_KEYS, PAINT_TYPES, CAR_PAINTS, DEFAULT_STYLE, stylingById, stylingAllowed } from '../data/styling.js';
import { NAME_MAX } from '../data/names.js';
import { next, nextInt, pick } from './rng.js';
import { checkText } from './text-filter.js';
import { cleanEngine, enginePart } from './engine.js';
import { levelOf, bonusOf } from './research.js';

// The part in a slot. An in-house engine is stored inside the design and turned into a part here.
export function partOf(design, slot) {
  if (slot === 'powertrain' && design.parts[slot] === 'own' && design.ownEngine) return enginePart(design.ownEngine);
  return partById(design.parts[slot]) || refPart(slot);
}

const C = BALANCE.car;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lin = (x, lo, hi) => ((x - lo) / (hi - lo)) * 100;

// ---------- Designs ----------
export function newDesign(bodyId = 'hatchback') {
  const body = bodyById(bodyId);
  return {
    id: null,
    name: '',
    body: body.id,
    shape: presetShape(body.id),
    parts: Object.fromEntries(SLOTS.map((slot) => [slot, (body.starter && body.starter[slot]) || refPart(slot).id])),
    style: { ...DEFAULT_STYLE },
  };
}

// Makes any design safe to use: unknown ids fall back to ordinary parts, numbers stay in range.
export function cleanDesign(input) {
  const d = input || {};
  const body = bodyById(d.body);
  const shape = {};
  const preset = presetShape(body.id);
  for (const key of SHAPE_KEYS) {
    const v = d.shape && Number.isFinite(d.shape[key]) ? d.shape[key] : preset[key];
    shape[key] = Math.round(clamp(v, 0, 1) * 1000) / 1000;
  }
  const parts = {};
  for (const slot of SLOTS) {
    const p = d.parts && partById(d.parts[slot]);
    parts[slot] = p && p.slot === slot ? p.id : refPart(slot).id;
  }
  let ownEngine = null;
  if (d.parts && d.parts.powertrain === 'own' && d.ownEngine) { parts.powertrain = 'own'; ownEngine = cleanEngine(d.ownEngine); }
  // An electric motor drives through its own single-speed unit, which fills the gearbox slot.
  const electric = ownEngine && ownEngine.kind === 'electric';
  if (electric) parts.gearbox = 'gb_single';
  else if (parts.gearbox === 'gb_single') parts.gearbox = refPart('gearbox').id;
  const style = { ...DEFAULT_STYLE };
  const s = d.style || {};
  if (PAINT_TYPES.some((t) => t.id === s.paintType)) style.paintType = s.paintType;
  for (const key of ['paint', 'paint2']) if (CAR_PAINTS.some((c) => c.id === s[key])) style[key] = s[key];
  for (const key of STYLING_KEYS) if (STYLING[key].some((o) => o.id === s[key]) && stylingAllowed(key, s[key], body)) style[key] = s[key];
  const name = typeof d.name === 'string' ? d.name.slice(0, NAME_MAX) : '';
  const out = { id: Number.isInteger(d.id) ? d.id : null, name, body: body.id, shape, parts, style };
  if (ownEngine) out.ownEngine = ownEngine;
  return out;
}

export function validateDesign(d) {
  if (!d || typeof d !== 'object') return ['design'];
  const clean = cleanDesign(d);
  const given = { id: d.id ?? null, name: d.name, body: d.body, shape: d.shape, parts: d.parts, style: d.style };
  if (d.ownEngine) given.ownEngine = d.ownEngine;
  const same = JSON.stringify({ ...clean, id: d.id ?? null }) === JSON.stringify(given);
  return same ? [] : ['design'];
}

// ---------- The physics, in one place ----------
// `over` swaps in neutral values, so the game can ask "what if this one thing were ordinary?"
function evaluateRaw(design, over = {}) {
  const realBody = bodyById(design.body);
  const body = over.form ? { ...realBody, width: NEUTRAL.width, baseWeight: NEUTRAL.baseWeight, cargo: NEUTRAL.cargo, seats: NEUTRAL.seats, cd: NEUTRAL.cd, style: realBody.style === 'convertible' ? 'hatch' : realBody.style } : realBody;
  const v = { ...shapeValues(design), ...(over.values || {}) };
  const part = (slot) => (over.parts && over.parts[slot]) || partOf(design, slot);
  const p = Object.fromEntries(SLOTS.map((slot) => [slot, part(slot)]));
  const st = over.plain ? DEFAULT_STYLE : { ...DEFAULT_STYLE, ...design.style };
  const styleOf = (key) => (stylingAllowed(key, st[key], realBody) ? stylingById(key, st[key]) : STYLING[key][0]);
  const spoiler = over.noSpoiler ? STYLING.spoiler[0] : styleOf('spoiler');
  const rack = over.noRack ? STYLING.rack[0] : styleOf('rack');

  // Size and weight
  const pre = realBody.shape;
  const sizeFactor = 0.5 + 0.5 * ((v.length * v.height) / (pre.length.preset * pre.height.preset));
  const shell = body.baseWeight * sizeFactor * (1 - (over.bonus ? over.bonus.weight : 0));
  const weight = shell + p.panels.weight * sizeFactor + SLOTS.filter((s) => s !== 'panels').reduce((n, s) => n + p[s].weight, 0);

  // Shape
  const tailSleek = realBody.style === 'hatch' || realBody.style === 'sedan' ? v.tail : 0.3;
  const sleek = over.sleek != null ? over.sleek : 0.3 * v.slope + 0.3 * v.rake + 0.2 * v.roof + 0.2 * tailSleek;
  const cd = clamp(body.cd + (0.5 - sleek) * C.cdSleek + (v.clearance - NEUTRAL.clearance) * C.cdClearance + v.arch * C.cdArch + (spoiler.drag || 0) + (rack.drag || 0), C.cdMin, C.cdMax);
  const area = body.width * v.height * C.frontalShare;
  const cda = cd * area;

  // Speed and acceleration
  const kw = p.powertrain.kw;
  const nm = p.powertrain.nm;
  const wheelPower = kw * 1000 * C.driveEfficiency;
  let lo = 5; let hi = 120;
  for (let i = 0; i < 40; i += 1) {
    const mid = (lo + hi) / 2;
    const need = 0.5 * C.airDensity * cda * mid ** 3 + weight * 9.81 * C.rollResistance * p.tyres.roll * mid;
    if (need > wheelPower) hi = mid; else lo = mid;
  }
  const topSpeed = lo * 3.6;
  const accel100 = Math.max(C.accelMin, C.accelK * (weight / kw) ** C.accelPower * p.gearbox.accel / Math.sqrt(p.tyres.grip));
  const fuelUse = p.powertrain.thirst * (1 - C.fuelWeightShare + C.fuelWeightShare * (weight / C.fuelWeightRef))
    * (1 - C.fuelDragShare + C.fuelDragShare * (cda / C.fuelDragRef)) * p.gearbox.fuelUse * p.tyres.roll;

  // Direct points from parts and styling
  const fx = Object.fromEntries(RATINGS.map((r) => [r, 0]));
  for (const slot of SLOTS) for (const [r, pts] of Object.entries(p[slot].fx)) fx[r] += pts;
  let stylePoints = (PAINT_TYPES.find((t) => t.id === st.paintType) || PAINT_TYPES[0]).style + spoiler.style + rack.style;
  for (const key of ['wheels', 'headlights', 'taillights', 'grille', 'stripe', 'decal']) stylePoints += styleOf(key).style;

  const powerToWeight = kw / (weight / 1000);
  const brakeNeed = (weight * topSpeed) / 1000;
  const brakeMargin = clamp(((p.brakes.stop - brakeNeed) / brakeNeed) * C.safetyBrakeGain, C.safetyBrakeMin, C.safetyBrakeMax);
  const load = Math.min(p.chassis.load, p.suspension.load);
  const crew = realBody.style === 'pickup' && v.tail > 0.5;
  const seats = crew ? 5 : body.seats;
  const cargo = body.cargo + (crew ? C.crewCabCargo : 0);

  const raw = {
    performance: C.perfPowerShare * clamp(lin(powerToWeight, C.perfPowerLow, C.perfPowerHigh), 0, 100)
      + (1 - C.perfPowerShare) * clamp(lin(topSpeed, C.perfSpeedLow, C.perfSpeedHigh), 0, 100) + fx.performance,
    handling: C.handlingBase + fx.handling - (weight - C.fuelWeightRef) * C.handlingPerKg - (v.height - NEUTRAL.height) * C.handlingHeight
      - (v.clearance - NEUTRAL.clearance) * C.handlingClearance + (NEUTRAL.wheelbase - v.wheelbase) * C.handlingWheelbase
      + (p.tyres.grip - 1) * C.handlingGrip + (spoiler.grip || 0) + (v.wheel - NEUTRAL.wheel) * C.handlingWheel + (body.width - NEUTRAL.width) * C.handlingWidth,
    comfort: C.comfortBase + fx.comfort + (v.wheelbase - NEUTRAL.wheelbase) * C.comfortWheelbase + (weight - C.fuelWeightRef) * C.comfortPerKg
      - (v.wheel - NEUTRAL.wheel) * C.comfortWheel + (v.height - NEUTRAL.height) * C.comfortHeight,
    safety: C.safetyBase + fx.safety + (weight - C.fuelWeightRef) * C.safetyPerKg + brakeMargin + (body.style === 'convertible' ? C.safetyOpenTop : 0),
    reliability: C.reliabilityBase + fx.reliability - Math.max(0, nm - p.gearbox.nmMax) * C.reliabilityTorque
      - Math.max(0, weight - load) * C.reliabilityLoad - Math.max(0, powerToWeight - C.reliabilityStressFrom) * C.reliabilityStress,
    efficiency: lin(fuelUse, C.efficiencyWorst, C.efficiencyBest) + fx.efficiency,
    utility: C.utilityBase + cargo * C.utilityCargo + (seats - 2) * C.utilitySeat + (v.length - NEUTRAL.length) * C.utilityLength
      + (v.height - NEUTRAL.height) * C.utilityHeight + (v.clearance - NEUTRAL.clearance) * C.utilityClearance
      + clamp((nm - 150) * C.utilityTorque, C.utilityTorqueMin, C.utilityTorqueMax) + fx.utility + (rack.load || 0),
    style: C.styleBase + fx.style + stylePoints + (sleek - NEUTRAL.sleek) * C.styleSleek + (v.wheel - NEUTRAL.wheel) * C.styleWheel - (v.height - NEUTRAL.height) * C.styleHeight,
  };

  // Research: points on every rating, and cheaper battery cells.
  if (over.bonus) for (const r of RATINGS) raw[r] += over.bonus.ratings[r] || 0;
  const cellCut = over.bonus && p.powertrain.cells ? over.bonus.cellCut * 0.6 : 0;
  const cost = realBody.shellCost * sizeFactor + SLOTS.reduce((n, s) => n + p[s].cost * (s === 'powertrain' ? 1 - cellCut : 1), 0)
    + (PAINT_TYPES.find((t) => t.id === st.paintType) || PAINT_TYPES[0]).cost
    + STYLING_KEYS.reduce((n, key) => n + styleOf(key).cost, 0);

  // An electric car's range: its battery, its weight and any range research.
  const range = p.powertrain.range ? p.powertrain.range * Math.pow(C.fuelWeightRef / weight, 0.6) * Math.pow(C.fuelDragRef / cda, 0.25) * (1 + (over.bonus ? over.bonus.range : 0)) : null;
  return { raw, weight, topSpeed, accel100, fuelUse, range, cd, area, kw, nm, powerToWeight, brakeNeed, load, cost, sleek, v, p, body: realBody, seats };
}

// What a neutral, ordinary value is for each thing the player can change about the shape.
const SHAPE_FACTORS = [
  { id: 'length', over: () => ({ values: { length: NEUTRAL.length } }), high: (e) => e.v.length > NEUTRAL.length },
  { id: 'wheelbase', over: () => ({ values: { wheelbase: NEUTRAL.wheelbase } }), high: (e) => e.v.wheelbase > NEUTRAL.wheelbase },
  { id: 'height', over: () => ({ values: { height: NEUTRAL.height } }), high: (e) => e.v.height > NEUTRAL.height },
  { id: 'clearance', over: () => ({ values: { clearance: NEUTRAL.clearance } }), high: (e) => e.v.clearance > NEUTRAL.clearance },
  { id: 'wheel', over: () => ({ values: { wheel: NEUTRAL.wheel } }), high: (e) => e.v.wheel > NEUTRAL.wheel },
  { id: 'sleek', over: () => ({ sleek: NEUTRAL.sleek }), high: (e) => e.sleek > NEUTRAL.sleek },
  { id: 'form', over: () => ({ form: true }), high: () => true },
  { id: 'spoiler', over: () => ({ noSpoiler: true }), high: () => true },
  { id: 'rack', over: () => ({ noRack: true }), high: () => true },
  { id: 'styling', over: () => ({ plain: true, noSpoiler: false }), high: () => true },
];

/**
 * Everything the game knows about a design.
 * ratings: the eight ratings, 0 to 100.
 * why: for each rating, up to three boosts and three drags, each { kind, id, high, heavy, amount }.
 * numbers: top speed (km/h), 0-100 km/h and 0-60 mph (s), fuel use (L/100 km), weight (kg), power (kW), cost.
 * warnings: [{ id, severe }] - severe ones mean the car cannot be built as it stands.
 */
export function carStats(designIn, ctx = BALANCE.maxLevel) {
  // ctx is the brand's level, or a stats context from research.js carrying its research bonus too.
  const level = levelOf(ctx);
  const bonus = bonusOf(ctx);
  const evaluate = (d, over = {}) => evaluateRaw(d, bonus ? { ...over, bonus } : over);
  const design = cleanDesign(designIn);
  const e = evaluate(design);
  const ratings = Object.fromEntries(RATINGS.map((r) => [r, Math.round(clamp(e.raw[r], 0, 100))]));

  // Why: swap each part and each shape choice for an ordinary one and see what changes.
  const found = Object.fromEntries(RATINGS.map((r) => [r, []]));
  const consider = (kind, id, other, extra) => {
    for (const r of RATINGS) {
      const amount = e.raw[r] - other.raw[r];
      if (Math.abs(amount) >= C.whyMin) found[r].push({ kind, id, amount: Math.round(amount * 10) / 10, ...extra });
    }
  };
  for (const slot of SLOTS) {
    const ref = refPart(slot);
    if (e.p[slot].id === ref.id) continue;
    consider('part', e.p[slot].id, evaluate(design, { parts: { [slot]: ref } }), { heavy: e.p[slot].weight > ref.weight * C.heavyPart, name: e.p[slot].own ? e.p[slot].name : undefined });
  }
  for (const f of SHAPE_FACTORS) consider('shape', f.id, evaluate(design, f.over()), { high: f.high(e) });
  const why = {};
  for (const r of RATINGS) {
    const sorted = found[r].sort((a, b) => b.amount - a.amount);
    why[r] = { up: sorted.filter((x) => x.amount > 0).slice(0, 3), down: sorted.filter((x) => x.amount < 0).reverse().slice(0, 3) };
  }

  // Combinations that do not work, as hints.
  const warnings = [];
  const body = e.body;
  const roomT = body.midEngine ? design.shape.tail : design.shape.bonnet;
  const bay = body.bay + (roomT - 0.5) * C.bayPerBonnet;
  if (e.p.powertrain.bulk > bay + C.baySlack) warnings.push({ id: body.midEngine ? 'engine_fit_mid' : 'engine_fit', severe: true });
  if (e.weight > e.p.chassis.load) warnings.push({ id: 'chassis_load', severe: true });
  if (e.weight > e.p.suspension.load) warnings.push({ id: 'suspension_load', severe: false });
  if (e.nm > e.p.gearbox.nmMax) warnings.push({ id: 'gearbox_torque', severe: false });
  if (e.p.brakes.stop < e.brakeNeed) warnings.push({ id: 'brakes_weak', severe: e.p.brakes.stop < e.brakeNeed * 0.75 });
  if (e.powerToWeight > 130 && e.p.tyres.grip < 1) warnings.push({ id: 'tyres_weak', severe: false });
  if (body.level > level || SLOTS.some((s) => e.p[s].level > level)) warnings.push({ id: 'locked', severe: true });
  // Hybrid and electric units need the Electric research first.
  const kind = e.p.powertrain.kind;
  if ((kind === 'hybrid' && !(bonus && bonus.hybrid)) || (kind === 'electric' && !(bonus && bonus.electric))) warnings.push({ id: 'locked_unit', severe: true });

  return {
    ratings,
    why,
    numbers: {
      topSpeed: Math.round(e.topSpeed),
      accel100: Math.round(e.accel100 * 10) / 10,
      accel60: Math.round(e.accel100 * C.accel60Share * 10) / 10,
      fuelUse: Math.round(e.fuelUse * 10) / 10,
      weight: Math.round(e.weight),
      power: e.kw,
      torque: e.nm,
      cost: Math.round(e.cost / 10) * 10,
      range: e.range ? Math.round(e.range) : null,
    },
    unit: kind || 'engine',
    ownEngine: !!e.p.powertrain.own,
    inhouse: SLOTS.filter((s) => e.p[s].inhouse).length,
    warnings,
    buildable: !warnings.some((w) => w.severe),
    seats: e.seats,
  };
}

export function availableBodies(level) { return BODIES.filter((b) => b.level <= level); }
export function availableParts(slot, level) { return partsForSlot(slot).filter((p) => p.level <= levelOf(level) && !p.fixed && !p.exclusive && !p.inhouse); }

// A random design that can be built at this level. Returns [design, rng].
export function randomDesign(rngIn, level = BALANCE.maxLevel) {
  let rng = rngIn;
  let design = null;
  for (let attempt = 0; attempt < 30; attempt += 1) {
    let body; let roll;
    [body, rng] = pick(rng, availableBodies(level));
    const d = newDesign(body.id);
    for (const key of SHAPE_KEYS) { [roll, rng] = next(rng); d.shape[key] = Math.round(roll * 100) / 100; }
    for (const slot of SLOTS) { let p; [p, rng] = pick(rng, availableParts(slot, level)); d.parts[slot] = p.id; }
    let t; let i;
    [t, rng] = pick(rng, PAINT_TYPES); d.style.paintType = t.id;
    [i, rng] = nextInt(rng, CAR_PAINTS.length); d.style.paint = CAR_PAINTS[i].id;
    [i, rng] = nextInt(rng, CAR_PAINTS.length); d.style.paint2 = CAR_PAINTS[i].id;
    for (const key of STYLING_KEYS) {
      const allowed = STYLING[key].filter((o) => stylingAllowed(key, o.id, body));
      let o; [o, rng] = pick(rng, allowed);
      [roll, rng] = next(rng);
      // Extras are left off more often than not, so cars do not all look overdressed.
      d.style[key] = ['spoiler', 'rack', 'stripe', 'decal'].includes(key) && roll < 0.6 ? 'none' : o.id;
    }
    design = cleanDesign(d);
    if (carStats(design, level).buildable) return [design, rng];
  }
  // Could not find a buildable mix by chance: fall back to ordinary parts on the last body.
  const safe = newDesign(design.body);
  return [cleanDesign({ ...safe, shape: design.shape, style: design.style }), rng];
}

// A name for a new or copied design that is not taken yet.
export function freeDesignName(designs, base) {
  const taken = new Set(designs.map((d) => d.name));
  const stem = (base || 'Model').replace(/ \d+$/, '').slice(0, NAME_MAX - 3);
  for (let i = base && !taken.has(base) ? 0 : 1; i < 100; i += 1) {
    const name = i === 0 ? base : `${stem} ${i}`;
    if (!taken.has(name) && checkText(name, { max: NAME_MAX }).ok) return name;
  }
  return `${stem} 99`;
}

export { PARTS };
