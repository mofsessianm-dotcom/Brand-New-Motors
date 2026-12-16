// The nine body types. Each is a preset plus the range every shape slider may move in,
// so a car always looks plausible. Slider values are stored as 0 to 1 inside these ranges.
// Units: metres, except bonnet (share of length) and slope, rake, roof, tail, arch (0 to 1).
// [min, max, preset]
const r = (min, max, preset) => ({ min, max, preset });

export const SHAPE_KEYS = ['length', 'wheelbase', 'height', 'clearance', 'bonnet', 'slope', 'rake', 'roof', 'tail', 'wheel', 'arch'];

// style: how the cabin and tail are built. doors: 2 or 4. width, baseWeight (bare shell, kg),
// cargo and seats feed Utility. cd is the drag of the basic form. bay is how big an engine fits (1 to 5).
export const BODIES = [
  { id: 'hatchback', level: 1, style: 'hatch', doors: 4, width: 1.76, baseWeight: 330, cargo: 40, seats: 5, cd: 0.32, bay: 3, frontShare: 0.47, belt: 0.56, shellCost: 1500,
    shape: { length: r(3.8, 4.5, 4.15), wheelbase: r(2.45, 2.75, 2.6), height: r(1.4, 1.58, 1.47), clearance: r(0.13, 0.19, 0.15), bonnet: r(0.2, 0.28, 0.235), slope: r(0.3, 0.9, 0.55), rake: r(0.4, 0.9, 0.6), roof: r(0, 0.6, 0.25), tail: r(0.1, 0.7, 0.35), wheel: r(0.58, 0.7, 0.63), arch: r(0, 1, 0.35) } },
  { id: 'pickup', level: 1, style: 'pickup', doors: 2, starter: { chassis: 'ch_ladder', suspension: 'su_leaf', powertrain: 'en_i4_20', interior: 'in_work' }, width: 1.92, baseWeight: 640, cargo: 90, seats: 3, cd: 0.42, bay: 5, frontShare: 0.44, belt: 0.56, shellCost: 2100,
    shape: { length: r(4.9, 5.6, 5.2), wheelbase: r(3.0, 3.5, 3.25), height: r(1.68, 1.92, 1.78), clearance: r(0.2, 0.3, 0.23), bonnet: r(0.22, 0.29, 0.25), slope: r(0, 0.45, 0.2), rake: r(0.15, 0.6, 0.35), roof: r(0, 0.25, 0.05), tail: r(0, 1, 0.2), wheel: r(0.72, 0.86, 0.78), arch: r(0, 1, 0.55) } },
  { id: 'coupe', level: 1, style: 'hatch', doors: 2, starter: { powertrain: 'en_i4_20', chassis: 'ch_stiff', brakes: 'br_disc' }, width: 1.84, baseWeight: 340, cargo: 22, seats: 4, cd: 0.29, bay: 4, frontShare: 0.45, belt: 0.6, shellCost: 2300,
    shape: { length: r(4.1, 4.7, 4.4), wheelbase: r(2.45, 2.75, 2.6), height: r(1.22, 1.36, 1.29), clearance: r(0.1, 0.15, 0.12), bonnet: r(0.26, 0.36, 0.31), slope: r(0.4, 1, 0.7), rake: r(0.6, 1, 0.8), roof: r(0.4, 1, 0.75), tail: r(0.3, 1, 0.7), wheel: r(0.62, 0.72, 0.67), arch: r(0, 1, 0.25) } },
  { id: 'city', level: 2, style: 'hatch', doors: 2, starter: { powertrain: 'en_i3_09' }, width: 1.62, baseWeight: 250, cargo: 25, seats: 4, cd: 0.33, bay: 2, frontShare: 0.47, belt: 0.55, shellCost: 1100,
    shape: { length: r(3.0, 3.7, 3.4), wheelbase: r(2.1, 2.5, 2.3), height: r(1.42, 1.62, 1.5), clearance: r(0.13, 0.18, 0.15), bonnet: r(0.14, 0.24, 0.18), slope: r(0.3, 0.9, 0.6), rake: r(0.3, 0.8, 0.55), roof: r(0, 0.5, 0.2), tail: r(0, 0.45, 0.15), wheel: r(0.54, 0.64, 0.58), arch: r(0, 1, 0.35) } },
  { id: 'sedan', level: 2, style: 'sedan', doors: 4, width: 1.82, baseWeight: 410, cargo: 45, seats: 5, cd: 0.29, bay: 4, frontShare: 0.45, belt: 0.57, shellCost: 1900,
    shape: { length: r(4.4, 5.1, 4.7), wheelbase: r(2.6, 3.0, 2.8), height: r(1.38, 1.52, 1.45), clearance: r(0.13, 0.18, 0.15), bonnet: r(0.23, 0.31, 0.27), slope: r(0.3, 0.9, 0.5), rake: r(0.4, 0.9, 0.65), roof: r(0, 0.7, 0.35), tail: r(0, 1, 0.5), wheel: r(0.62, 0.72, 0.66), arch: r(0, 1, 0.3) } },
  { id: 'suv', level: 2, style: 'hatch', doors: 4, width: 1.88, baseWeight: 570, cargo: 65, seats: 5, cd: 0.37, bay: 4, frontShare: 0.45, belt: 0.56, cladding: true, shellCost: 2400,
    shape: { length: r(4.3, 5.0, 4.6), wheelbase: r(2.6, 2.95, 2.75), height: r(1.62, 1.9, 1.72), clearance: r(0.18, 0.27, 0.21), bonnet: r(0.22, 0.3, 0.26), slope: r(0.1, 0.6, 0.3), rake: r(0.2, 0.7, 0.45), roof: r(0, 0.4, 0.1), tail: r(0, 0.5, 0.15), wheel: r(0.68, 0.82, 0.74), arch: r(0, 1, 0.55) } },
  { id: 'van', level: 3, style: 'van', doors: 2, width: 1.9, baseWeight: 610, cargo: 100, seats: 3, cd: 0.38, bay: 3, frontShare: 0.4, belt: 0.5, shellCost: 2200,
    shape: { length: r(4.4, 5.3, 4.8), wheelbase: r(2.8, 3.3, 3.0), height: r(1.85, 2.15, 1.95), clearance: r(0.15, 0.2, 0.17), bonnet: r(0.1, 0.18, 0.14), slope: r(0.3, 0.9, 0.6), rake: r(0.4, 0.9, 0.65), roof: r(0, 0.15, 0.03), tail: r(0, 0.2, 0.05), wheel: r(0.62, 0.72, 0.66), arch: r(0, 1, 0.35) } },
  { id: 'convertible', level: 3, style: 'convertible', doors: 2, width: 1.8, baseWeight: 370, cargo: 15, seats: 2, cd: 0.34, bay: 4, frontShare: 0.45, belt: 0.6, shellCost: 2600,
    shape: { length: r(3.9, 4.6, 4.2), wheelbase: r(2.35, 2.7, 2.5), height: r(1.2, 1.34, 1.27), clearance: r(0.1, 0.15, 0.12), bonnet: r(0.27, 0.37, 0.32), slope: r(0.4, 1, 0.7), rake: r(0.5, 1, 0.75), roof: r(0, 0, 0), tail: r(0, 1, 0.5), wheel: r(0.6, 0.7, 0.65), arch: r(0, 1, 0.25) } },
  { id: 'supercar', level: 5, style: 'hatch', doors: 2, width: 1.98, baseWeight: 370, cargo: 8, seats: 2, cd: 0.3, bay: 5, frontShare: 0.43, belt: 0.62, midEngine: true, shellCost: 6000,
    shape: { length: r(4.3, 4.8, 4.55), wheelbase: r(2.55, 2.8, 2.67), height: r(1.08, 1.22, 1.14), clearance: r(0.09, 0.13, 0.105), bonnet: r(0.16, 0.24, 0.2), slope: r(0.7, 1, 0.9), rake: r(0.8, 1, 0.95), roof: r(0.5, 1, 0.8), tail: r(0.6, 1, 0.85), wheel: r(0.66, 0.74, 0.7), arch: r(0, 1, 0.2) } },
];

export const bodyById = (id) => BODIES.find((b) => b.id === id) || BODIES[0];

// A body the stats model compares every car against when it explains a rating.
export const NEUTRAL = { width: 1.78, baseWeight: 330, cargo: 40, seats: 5, cd: 0.33, length: 4.3, wheelbase: 2.65, height: 1.5, clearance: 0.16, wheel: 0.66, sleek: 0.5 };

// Turns stored 0-to-1 slider positions into real measurements for this body type.
export function shapeValues(design) {
  const body = bodyById(design.body);
  const out = {};
  for (const key of SHAPE_KEYS) {
    const range = body.shape[key];
    const t = Math.max(0, Math.min(1, Number.isFinite(design.shape[key]) ? design.shape[key] : 0.5));
    out[key] = range.min + (range.max - range.min) * t;
  }
  return out;
}

// The 0-to-1 slider positions of the body's preset.
export function presetShape(bodyId) {
  const body = bodyById(bodyId);
  const out = {};
  for (const key of SHAPE_KEYS) {
    const range = body.shape[key];
    out[key] = range.max > range.min ? Math.round(((range.preset - range.min) / (range.max - range.min)) * 100) / 100 : 0;
  }
  return out;
}
