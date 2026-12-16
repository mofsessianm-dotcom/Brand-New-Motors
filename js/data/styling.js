// Cosmetic choices for a car. Ids are stored in saves: never rename or reuse one.
// style: points added to the Style rating. cost: added to the build cost.

// Paint colours. 'brand1' and 'brand2' follow the player's brand colours.
export const CAR_PAINTS = [
  { id: 'brand1' }, { id: 'brand2' },
  { id: 'white', hex: '#f2f4f7' }, { id: 'silver', hex: '#b9c0cc' }, { id: 'graphite', hex: '#4a5262' }, { id: 'black', hex: '#1b1e27' },
  { id: 'red', hex: '#d63a3a' }, { id: 'maroon', hex: '#7d1f2c' }, { id: 'orange', hex: '#f07a1c' }, { id: 'yellow', hex: '#f2c416' },
  { id: 'lime', hex: '#9ccf2f' }, { id: 'green', hex: '#2f9a5f' }, { id: 'racing', hex: '#1d5a3f' }, { id: 'teal', hex: '#17a39a' },
  { id: 'sky', hex: '#55b8f0' }, { id: 'blue', hex: '#2f5fd0' }, { id: 'navy', hex: '#1b2a5c' }, { id: 'purple', hex: '#7a4bc2' },
  { id: 'pink', hex: '#ee7fb0' }, { id: 'sand', hex: '#d8c59a' }, { id: 'brown', hex: '#7c4f33' }, { id: 'cream', hex: '#efe6cf' },
];

export const PAINT_TYPES = [
  { id: 'solid', style: 0, cost: 0 },
  { id: 'metallic', style: 4, cost: 180 },
  { id: 'twotone', style: 5, cost: 240 },
];

export const STYLING = {
  wheels: [
    { id: 'steel', style: -3, cost: 0 }, { id: 'cap', style: 0, cost: 40 }, { id: 'five', style: 4, cost: 160 },
    { id: 'twin', style: 5, cost: 220 }, { id: 'mesh', style: 6, cost: 260 }, { id: 'turbine', style: 5, cost: 240 },
    { id: 'star', style: 6, cost: 280 }, { id: 'dish', style: 4, cost: 200 }, { id: 'aero', style: 2, cost: 180 },
    { id: 'offroad', style: 3, cost: 210 },
  ],
  headlights: [
    { id: 'round', style: 0, cost: 0 }, { id: 'square', style: 0, cost: 0 }, { id: 'slim', style: 4, cost: 120 },
    { id: 'swept', style: 3, cost: 90 }, { id: 'twin', style: 2, cost: 70 }, { id: 'wedge', style: 3, cost: 90 },
  ],
  taillights: [
    { id: 'block', style: 0, cost: 0 }, { id: 'tall', style: 1, cost: 20 }, { id: 'strip', style: 4, cost: 110 },
    { id: 'round', style: 2, cost: 50 }, { id: 'hook', style: 3, cost: 80 }, { id: 'wedge', style: 3, cost: 80 },
  ],
  grille: [
    { id: 'slats', style: 0, cost: 0 }, { id: 'bars', style: 1, cost: 20 }, { id: 'mesh', style: 3, cost: 60 },
    { id: 'wide', style: 2, cost: 40 }, { id: 'split', style: 3, cost: 60 }, { id: 'hex', style: 4, cost: 80 },
    { id: 'chrome', style: 4, cost: 110 }, { id: 'smooth', style: 2, cost: 30 },
  ],
  // drag: change to the drag figure. grip: points of Handling. load: points of Utility.
  spoiler: [
    { id: 'none', style: 0, cost: 0 }, { id: 'lip', style: 2, cost: 60, drag: -0.004, grip: 1 },
    { id: 'duck', style: 3, cost: 90, drag: 0.002, grip: 2 }, { id: 'wing', style: 5, cost: 220, drag: 0.016, grip: 5 },
    { id: 'roof', style: 2, cost: 70, drag: -0.003, grip: 1 },
  ],
  rack: [
    { id: 'none', style: 0, cost: 0 }, { id: 'rails', style: 1, cost: 60, drag: 0.008, load: 4 },
    { id: 'basket', style: 1, cost: 140, drag: 0.03, load: 9 },
  ],
  stripe: [
    { id: 'none', style: 0, cost: 0 }, { id: 'sill', style: 2, cost: 30 }, { id: 'pin', style: 2, cost: 30 },
    { id: 'hockey', style: 3, cost: 40 }, { id: 'band', style: 3, cost: 40 },
  ],
  decal: [
    { id: 'none', style: 0, cost: 0 }, { id: 'roundel', style: 2, cost: 30 }, { id: 'flames', style: 2, cost: 40 },
    { id: 'star', style: 2, cost: 30 }, { id: 'check', style: 2, cost: 30 },
  ],
};
export const STYLING_KEYS = Object.keys(STYLING);

export function stylingById(key, id) {
  return STYLING[key].find((o) => o.id === id) || STYLING[key][0];
}

// Racks and roof spoilers need a roof; some bodies have none or the wrong kind.
export function stylingAllowed(key, id, body) {
  if (id === 'none') return true;
  if (key === 'rack') return body.style !== 'convertible';
  if (key === 'spoiler' && id === 'roof') return body.style === 'hatch' || body.style === 'van';
  return true;
}

export const DEFAULT_STYLE = {
  paintType: 'solid', paint: 'brand1', paint2: 'white', wheels: 'cap', headlights: 'round', taillights: 'block',
  grille: 'slats', spoiler: 'none', rack: 'none', stripe: 'none', decal: 'none',
};
