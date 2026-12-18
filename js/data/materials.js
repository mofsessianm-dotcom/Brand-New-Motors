// Materials, and the in-house bodies and chassis a brand can make from them.
// Names are in strings.js under materials and inhouse.
export const MATERIALS = ['steel', 'aluminium', 'carbon', 'plastics', 'chips', 'cells'];

// The main material of a bought part, so its price can follow the market.
export function partMaterial(part) {
  if (part.cells) return 'cells';
  if (part.material) return part.material;
  const id = part.id || '';
  if (/alu|light/.test(id)) return 'aluminium';
  if (/carbon/.test(id)) return 'carbon';
  if (/fibre/.test(id)) return 'plastics';
  if (part.slot === 'tech') return 'chips';
  if (['tyres', 'interior', 'safety'].includes(part.slot)) return 'plastics';
  return 'steel';
}

// In-house bodies and chassis: every material at three qualities. Each is a real part in the
// catalogue (so designs can use it), sold only to a brand that has tooled up for it.
const Q = [1, 2, 3];
const CHASSIS = {
  steel: { weight: 270, load: 1800, cost: 640, fx: { handling: 6, safety: 5, reliability: 2 } },
  aluminium: { weight: 200, load: 1700, cost: 1050, fx: { handling: 9, safety: 4, reliability: 1 } },
  carbon: { weight: 130, load: 1650, cost: 2300, fx: { handling: 13, safety: 9, reliability: -1 } },
};
const PANELS = {
  steel: { weight: 150, cost: 340, fx: { safety: 3, reliability: 6 } },
  aluminium: { weight: 95, cost: 900, fx: { style: 3, reliability: 4 } },
  carbon: { weight: 55, cost: 1650, fx: { style: 6, reliability: 2, safety: 2 } },
};
function make(slot, material, q, t) {
  const fx = {};
  for (const [r, v] of Object.entries(t.fx)) fx[r] = v + (v > 0 ? q - 1 : 0);
  fx.reliability = (fx.reliability || 0) + (q - 1);
  const id = `ih_${slot === 'chassis' ? 'ch' : 'bd'}_${material}_${q}`;
  const extra = slot === 'chassis' ? { load: t.load + (q - 1) * 80 } : {};
  return { id, slot, tier: 3, level: 3, supplier: null, inhouse: true, material, quality: q, cost: Math.round(t.cost * (1 + 0.18 * (q - 1))), weight: Math.round(t.weight * (1 - 0.03 * (q - 1))), fx, ...extra };
}
export const INHOUSE_PARTS = [
  ...Object.entries(CHASSIS).flatMap(([m, t]) => Q.map((q) => make('chassis', m, q, t))),
  ...Object.entries(PANELS).flatMap(([m, t]) => Q.map((q) => make('panels', m, q, t))),
];
export const inhouseId = (slot, material, quality) => `ih_${slot === 'chassis' ? 'ch' : 'bd'}_${material}_${quality}`;
