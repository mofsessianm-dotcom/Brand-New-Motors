// The parts a logo can be made from. Ids are stored in saves: never rename or reuse one.
// Geometry lives in js/ui/logo-art.js. This file only holds what the simulation needs.

// fit: how large an emblem sits comfortably inside the shape. dy: how far below centre it sits.
// round: curved text follows the edge well.
export const LOGO_SHAPES = [
  { id: 'shield', fit: 0.8, dy: -3 },
  { id: 'shield_flat', fit: 0.8, dy: -5 },
  { id: 'shield_crest', fit: 0.78, dy: 0 },
  { id: 'circle', fit: 0.88, dy: 0, round: true },
  { id: 'oval', fit: 0.68, dy: 0 },
  { id: 'hexagon', fit: 0.82, dy: 0, round: true },
  { id: 'hexagon_flat', fit: 0.82, dy: 0, round: true },
  { id: 'diamond', fit: 0.6, dy: 0 },
  { id: 'squircle', fit: 0.88, dy: 0, round: true },
  { id: 'plaque', fit: 0.56, dy: 0 },
  { id: 'octagon', fit: 0.88, dy: 0, round: true },
  { id: 'pentagon', fit: 0.74, dy: -7 },
  { id: 'pennant', fit: 0.52, dy: -14 },
  { id: 'burst', fit: 0.8, dy: 0, round: true },
  { id: 'wings', fit: 0.56, dy: 0 },
  { id: 'arch', fit: 0.74, dy: 6 },
  { id: 'ribbon', fit: 0.44, dy: 0 },
  { id: 'keystone', fit: 0.68, dy: 4 },
  // Added in session 8.
  { id: 'star5', fit: 0.5, dy: 5 },
  { id: 'cog', fit: 0.74, dy: 0, round: true },
  { id: 'triangle', fit: 0.5, dy: 16 },
  { id: 'heater', fit: 0.78, dy: -3 },
  { id: 'seal', fit: 0.84, dy: 0, round: true },
  { id: 'capsule', fit: 0.5, dy: 0 },
  { id: 'lozenge', fit: 0.56, dy: 0 },
  { id: 'roundel_tab', fit: 0.72, dy: -6 },
];

export const LOGO_EMBLEMS = [
  'bolt', 'bolt_double', 'spark', 'star', 'star8', 'stars3', 'sun', 'moon',
  'peak', 'peaks_snow', 'wave', 'flame', 'leaf', 'drop', 'tree',
  'gear', 'wheel', 'nut', 'wrench', 'gauge', 'horseshoe',
  'chevron', 'arrow', 'wing', 'wings', 'swoosh', 'road', 'flag', 'speed_lines',
  'fox', 'cat', 'bull', 'eagle', 'owl', 'fish', 'paw', 'antlers', 'fin', 'bird',
  'crown', 'ring', 'target', 'gem', 'anchor', 'hex3', 'delta', 'infinity', 'heart', 'globe',
  // Added in session 8.
  'wolf', 'bear', 'hare', 'rocket', 'piston', 'compass', 'key', 'comet', 'snowflake', 'feather', 'trophy', 'planet', 'turbo', 'mountain_sun',
];
export const LOGO_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((c) => `letter_${c}`);
export const ALL_EMBLEMS = [...LOGO_EMBLEMS, ...LOGO_LETTERS];

// behind: usually drawn under the shape.
export const LOGO_ACCENTS = [
  { id: 'inset' }, { id: 'ring' }, { id: 'underline' }, { id: 'bars' }, { id: 'dots3' }, { id: 'side_stars' },
  { id: 'wings_back', behind: true }, { id: 'laurel', behind: true }, { id: 'burst_back', behind: true },
  { id: 'banner' }, { id: 'crown_top' }, { id: 'chevron_low' },
  // Added in session 8.
  { id: 'ring_double' }, { id: 'ring_dots' }, { id: 'stars_arc' }, { id: 'pinstripes' }, { id: 'corner_dots' }, { id: 'ribbon_tails' },
  { id: 'rays_back', behind: true }, { id: 'flags_crossed', behind: true }, { id: 'shield_back', behind: true }, { id: 'halo_back', behind: true },
];

// Fills drawn inside the badge shape in a second colour (shape layer: p, pc).
export const LOGO_PATTERNS = ['none', 'split', 'split_diag', 'band_top', 'band_mid', 'stripes', 'pinstripe', 'chequer', 'carbon', 'sunburst', 'rings'];
// How the whole badge is finished (logo.finish). Flat is the first look.
export const LOGO_FINISHES = ['flat', 'gloss', 'metal', 'enamel'];
// Outline around the shape or an emblem (o): none, thin, normal, thick. Shapes start normal, emblems none.
export const OUTLINE_WIDTHS = [0, 2.6, 5, 8];
// Lettering for text layers (f).
export const TEXT_FONTS = ['wide', 'bold', 'serif'];

export const TEXT_PATHS = ['straight', 'arc', 'arc_down'];
// b1 and b2 are the two brand colours. Light and dark stay the same for every brand.
export const COLOUR_ROLES = ['b1', 'b2', 'light', 'dark', 'b1deep', 'b2deep', 'gold', 'silver'];
export const ROLE_LIGHT = '#f4f6fa';
export const ROLE_DARK = '#0b1220';
export const ROLE_GOLD = '#d4a43c';
export const ROLE_SILVER = '#c2c7cf';

export const LOGO_LIMITS = {
  move: 45,            // furthest a layer can be dragged from the centre
  scaleMin: 0.3, scaleMax: 1.8,
  textMax: 12,
  accentsMax: 4,       // 2 until session 8
  emblemsMax: 2,
  textsMax: 2,
  layersMax: 8,        // 5 until session 8
};

export const shapeById = (id) => LOGO_SHAPES.find((s) => s.id === id) || LOGO_SHAPES[0];
export const accentById = (id) => LOGO_ACCENTS.find((a) => a.id === id) || LOGO_ACCENTS[0];
