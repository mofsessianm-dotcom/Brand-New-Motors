// The starter parts catalogue: Levels 1 and 2. Later phases add more.
// Every part: slot, tier (1 basic, 2 good, 3 premium), level it unlocks at, supplier, spot cost,
// weight in kg, and fx: points it adds to ratings directly. `ref: true` marks the ordinary part
// each slot is compared against when the game explains a rating.
// Extra numbers by slot:
//   chassis, suspension: load  = heaviest car it copes with, kg
//   powertrain:          kw, nm, bulk (1 small to 5 huge), thirst (L/100 km in an ordinary car), fuel
//   gearbox:             nmMax (torque it copes with), accel and fuel multipliers
//   brakes:              stop  = stopping power; a car needs weight x top speed / 1000
//   tyres:               grip and roll multipliers
const P = (id, slot, tier, level, supplier, cost, weight, fx = {}, extra = {}) => ({ id, slot, tier, level, supplier, cost, weight, fx, ...extra });
const L1 = 'brindlewick';

export const SLOTS = ['chassis', 'panels', 'powertrain', 'gearbox', 'suspension', 'brakes', 'tyres', 'interior', 'safety', 'tech'];

export const PARTS = [
  P('ch_ladder', 'chassis', 1, 1, L1, 700, 330, { handling: -8, utility: 10, reliability: 4, comfort: -4, safety: -2 }, { load: 2600 }),
  P('ch_basic', 'chassis', 1, 1, L1, 600, 260, {}, { load: 1550, ref: true }),
  P('ch_stiff', 'chassis', 2, 1, L1, 950, 270, { handling: 6, safety: 4 }, { load: 1750 }),
  P('ch_light', 'chassis', 3, 2, 'dunmere', 1900, 190, { handling: 10, safety: -2, reliability: -3 }, { load: 1450 }),
  P('ch_safety', 'chassis', 2, 2, 'dunmere', 1300, 300, { safety: 12, handling: 2 }, { load: 1850 }),
  P('ch_heavy', 'chassis', 3, 2, 'dunmere', 1500, 400, { utility: 16, handling: -10, comfort: -5, reliability: 6 }, { load: 3400 }),

  P('bd_steel', 'panels', 1, 1, L1, 400, 150, {}, { ref: true }),
  P('bd_thick', 'panels', 1, 1, L1, 480, 200, { safety: 5, reliability: 4, utility: 3 }),
  P('bd_galv', 'panels', 2, 1, L1, 620, 155, { reliability: 8 }),
  P('bd_alu', 'panels', 3, 2, 'dunmere', 1400, 95, { style: 3, reliability: 3 }),
  P('bd_fibre', 'panels', 2, 2, 'dunmere', 900, 80, { safety: -6, style: 4, reliability: -2 }),
  P('bd_hss', 'panels', 3, 2, 'dunmere', 1100, 135, { safety: 8, reliability: 3 }),

  P('en_i3_09', 'powertrain', 1, 1, L1, 900, 78, { reliability: 2, comfort: -4 }, { kw: 44, nm: 85, bulk: 1, thirst: 5.2, fuel: 'petrol' }),
  P('en_i4_14', 'powertrain', 1, 1, L1, 1300, 105, {}, { kw: 64, nm: 125, bulk: 2, thirst: 6.2, fuel: 'petrol', ref: true }),
  P('en_i4_20', 'powertrain', 2, 1, L1, 1900, 135, {}, { kw: 98, nm: 185, bulk: 3, thirst: 7.6, fuel: 'petrol' }),
  P('en_i4t_16', 'powertrain', 3, 2, 'orrowby', 2800, 128, { reliability: -6 }, { kw: 125, nm: 240, bulk: 2, thirst: 7.0, fuel: 'petrol' }),
  P('en_d4_22', 'powertrain', 2, 2, 'orrowby', 2600, 185, { comfort: -5, reliability: 5 }, { kw: 96, nm: 320, bulk: 3, thirst: 5.6, fuel: 'diesel' }),
  P('en_i6_30', 'powertrain', 3, 2, 'orrowby', 3900, 195, { comfort: 6 }, { kw: 170, nm: 300, bulk: 4, thirst: 9.8, fuel: 'petrol' }),
  P('en_v8_46', 'powertrain', 3, 2, 'orrowby', 5200, 245, { comfort: 4, style: 3 }, { kw: 228, nm: 430, bulk: 5, thirst: 13.2, fuel: 'petrol' }),

  P('gb_m4', 'gearbox', 1, 1, L1, 350, 38, {}, { nmMax: 200, accel: 1.08, fuelUse: 1.06 }),
  P('gb_m5', 'gearbox', 1, 1, L1, 520, 42, {}, { nmMax: 260, accel: 1, fuelUse: 1, ref: true }),
  P('gb_a3', 'gearbox', 2, 1, L1, 800, 62, { comfort: 8 }, { nmMax: 300, accel: 1.18, fuelUse: 1.12 }),
  P('gb_m6', 'gearbox', 3, 2, 'orrowby', 1100, 46, { handling: 2 }, { nmMax: 340, accel: 0.93, fuelUse: 0.97 }),
  P('gb_a5', 'gearbox', 2, 2, 'orrowby', 1400, 70, { comfort: 10 }, { nmMax: 380, accel: 1.06, fuelUse: 1.04 }),
  P('gb_hd', 'gearbox', 2, 2, 'orrowby', 1200, 68, { utility: 6, reliability: 5 }, { nmMax: 520, accel: 1.05, fuelUse: 1.03 }),

  P('su_leaf', 'suspension', 1, 1, L1, 300, 85, { utility: 10, comfort: -8, handling: -6, reliability: 4 }, { load: 3000 }),
  P('su_basic', 'suspension', 1, 1, L1, 380, 60, {}, { load: 1700, ref: true }),
  P('su_soft', 'suspension', 2, 1, L1, 520, 62, { comfort: 10, handling: -4 }, { load: 1700 }),
  P('su_sport', 'suspension', 2, 2, 'grippwell', 780, 58, { handling: 12, comfort: -5 }, { load: 1650 }),
  P('su_multi', 'suspension', 3, 2, 'grippwell', 1300, 72, { handling: 8, comfort: 8 }, { load: 2000 }),
  P('su_lift', 'suspension', 2, 2, 'grippwell', 900, 90, { utility: 12, handling: -8, comfort: -2 }, { load: 2800 }),

  P('br_drum', 'brakes', 1, 1, L1, 180, 44, { safety: -4 }, { stop: 190 }),
  P('br_mix', 'brakes', 1, 1, L1, 300, 42, {}, { stop: 260, ref: true }),
  P('br_disc', 'brakes', 2, 1, L1, 480, 44, { safety: 4 }, { stop: 340 }),
  P('br_vent', 'brakes', 2, 2, 'grippwell', 760, 50, { safety: 7, handling: 2 }, { stop: 450 }),
  P('br_abs', 'brakes', 3, 2, 'grippwell', 1100, 52, { safety: 12 }, { stop: 430 }),
  P('br_perf', 'brakes', 3, 2, 'grippwell', 1500, 60, { safety: 9, handling: 4, comfort: -2 }, { stop: 600 }),

  P('ty_budget', 'tyres', 1, 1, L1, 160, 38, { handling: -5, safety: -3 }, { grip: 0.92, roll: 1.03 }),
  P('ty_std', 'tyres', 1, 1, L1, 240, 40, {}, { grip: 1, roll: 1, ref: true }),
  P('ty_eco', 'tyres', 2, 1, L1, 320, 37, { handling: -2 }, { grip: 0.96, roll: 0.93 }),
  P('ty_sport', 'tyres', 2, 2, 'grippwell', 520, 42, { handling: 9, comfort: -3 }, { grip: 1.1, roll: 1.04 }),
  P('ty_mud', 'tyres', 2, 2, 'grippwell', 480, 56, { utility: 9, comfort: -4, handling: -4 }, { grip: 0.95, roll: 1.08 }),
  P('ty_tour', 'tyres', 3, 2, 'grippwell', 560, 41, { comfort: 7, safety: 2 }, { grip: 1.02, roll: 0.98 }),

  P('in_bare', 'interior', 1, 1, L1, 250, 60, { comfort: -10, style: -4 }),
  P('in_cloth', 'interior', 1, 1, L1, 450, 85, {}, { ref: true }),
  P('in_work', 'interior', 1, 1, L1, 420, 80, { utility: 8, comfort: -3, reliability: 3 }),
  P('in_plush', 'interior', 2, 2, 'tessaly', 900, 110, { comfort: 10, style: 2 }),
  P('in_sport', 'interior', 2, 2, 'tessaly', 950, 78, { handling: 3, style: 6, comfort: -2 }),
  P('in_leather', 'interior', 3, 2, 'tessaly', 1800, 125, { comfort: 16, style: 8 }),

  P('sf_belts', 'safety', 1, 1, L1, 80, 8, { safety: -6 }),
  P('sf_basic', 'safety', 1, 1, L1, 180, 14, {}, { ref: true }),
  P('sf_bars', 'safety', 2, 1, L1, 360, 38, { safety: 10 }),
  P('sf_airbag', 'safety', 2, 2, 'tessaly', 620, 22, { safety: 14 }),
  P('sf_twin', 'safety', 3, 2, 'tessaly', 1050, 34, { safety: 22 }),
  P('sf_cage', 'safety', 2, 2, 'tessaly', 700, 55, { safety: 12, comfort: -6, handling: 3, style: 2 }),

  P('tk_none', 'tech', 1, 1, L1, 0, 0, { comfort: -3 }),
  P('tk_radio', 'tech', 1, 1, L1, 150, 8, {}, { ref: true }),
  P('tk_comfort', 'tech', 2, 1, L1, 520, 28, { comfort: 8, reliability: -3, efficiency: -2 }),
  P('tk_trip', 'tech', 2, 2, 'tessaly', 680, 12, { comfort: 5, efficiency: 4, reliability: -2 }),
  P('tk_chip', 'tech', 3, 2, 'tessaly', 900, 6, { efficiency: 6, performance: 3, reliability: -2 }),
  P('tk_premium', 'tech', 3, 2, 'tessaly', 1300, 35, { comfort: 12, style: 3, reliability: -5 }),
];

const BY_ID = new Map(PARTS.map((p) => [p.id, p]));
export const partById = (id) => BY_ID.get(id) || null;
export const partsForSlot = (slot) => PARTS.filter((p) => p.slot === slot);
export const refPart = (slot) => PARTS.find((p) => p.slot === slot && p.ref);
export const RATINGS = ['performance', 'handling', 'comfort', 'safety', 'reliability', 'efficiency', 'utility', 'style'];
