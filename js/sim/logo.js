// Logos as data: what a valid logo is, and how good-looking random ones are made. Pure.
import {
  LOGO_SHAPES, LOGO_EMBLEMS, ALL_EMBLEMS, LOGO_ACCENTS, TEXT_PATHS, COLOUR_ROLES, LOGO_LIMITS as L,
  ROLE_LIGHT, ROLE_DARK, ROLE_GOLD, ROLE_SILVER, LOGO_PATTERNS, LOGO_FINISHES, OUTLINE_WIDTHS, TEXT_FONTS, shapeById,
} from '../data/logo-parts.js';
import { PALETTE, contrast, mixHex } from '../data/palette.js';
import { BALANCE as B } from '../data/balance.js';
import { next, nextInt, pick } from './rng.js';

const num = (v) => typeof v === 'number' && Number.isFinite(v);
const TEXT_OK = /^[A-Za-z0-9 .'&\-]*$/;

export function makeLayer(kind, art, extra = {}) {
  return { kind, art, x: 0, y: 0, s: 1, r: 0, c: 'b2', ...extra };
}

// Keeps a layer's numbers inside the limits.
export function clampLayer(layer) {
  const c = (v, lo, hi) => Math.max(lo, Math.min(hi, num(v) ? v : 0));
  const round = (v) => Math.round(v * 100) / 100;
  return {
    ...layer,
    x: round(c(layer.x, -L.move, L.move)),
    y: round(c(layer.y, -L.move, L.move)),
    s: round(c(layer.s, L.scaleMin, L.scaleMax)),
    r: Math.round(((c(layer.r, -3600, 3600) % 360) + 540) % 360 - 180),
  };
}

// Returns a list of problems. An empty list means the logo is valid.
export function validateLogo(logo) {
  if (!logo || !Array.isArray(logo.layers)) return ['logo'];
  const p = [];
  if (logo.finish !== undefined && !LOGO_FINISHES.includes(logo.finish)) p.push('finish');
  const count = { shape: 0, emblem: 0, text: 0, accent: 0 };
  if (logo.layers.length < 2 || logo.layers.length > L.layersMax) p.push('layer count');
  for (const l of logo.layers) {
    if (!l || !(l.kind in count)) { p.push('layer kind'); continue; }
    count[l.kind] += 1;
    if (![l.x, l.y, l.s, l.r].every(num)) p.push('layer numbers');
    else if (Math.abs(l.x) > L.move || Math.abs(l.y) > L.move || l.s < L.scaleMin || l.s > L.scaleMax || Math.abs(l.r) > 180) p.push('layer range');
    if (!COLOUR_ROLES.includes(l.c)) p.push('layer colour');
    // Optional styling (session 8): outline, pattern and lettering.
    if (l.o !== undefined && !(Number.isInteger(l.o) && l.o >= 0 && l.o < OUTLINE_WIDTHS.length)) p.push('outline');
    if (l.oc !== undefined && !COLOUR_ROLES.includes(l.oc)) p.push('outline colour');
    if (l.p !== undefined && !LOGO_PATTERNS.includes(l.p)) p.push('pattern');
    if (l.pc !== undefined && !COLOUR_ROLES.includes(l.pc)) p.push('pattern colour');
    if (l.f !== undefined && !TEXT_FONTS.includes(l.f)) p.push('font');
    if (l.kind === 'shape' && !LOGO_SHAPES.some((s) => s.id === l.art)) p.push('shape');
    if (l.kind === 'emblem' && !ALL_EMBLEMS.includes(l.art)) p.push('emblem');
    if (l.kind === 'accent' && !LOGO_ACCENTS.some((a) => a.id === l.art)) p.push('accent');
    if (l.kind === 'text') {
      if (typeof l.text !== 'string' || !l.text.length || l.text.length > L.textMax || !TEXT_OK.test(l.text)) p.push('text');
      if (!TEXT_PATHS.includes(l.path)) p.push('text path');
    }
  }
  if (count.shape !== 1) p.push('one shape');
  if (count.emblem < 1 || count.emblem > L.emblemsMax) p.push('emblems');
  if (count.text > L.textsMax) p.push('texts');
  if (count.accent > L.accentsMax) p.push('accents');
  return p;
}

export function roleHex(role, hexes) {
  if (role === 'b1') return hexes[0];
  if (role === 'b2') return hexes[1];
  if (role === 'b1deep') return mixHex(hexes[0], '#000000', 0.42);
  if (role === 'b2deep') return mixHex(hexes[1], '#000000', 0.42);
  if (role === 'gold') return ROLE_GOLD;
  if (role === 'silver') return ROLE_SILVER;
  return role === 'light' ? ROLE_LIGHT : ROLE_DARK;
}

// The colour role that shows up best on top of another one.
function bestOn(underRole, hexes, prefer) {
  const under = roleHex(underRole, hexes);
  const options = prefer.filter((r) => r !== underRole);
  let best = options[0];
  for (const r of options) {
    if (contrast(roleHex(r, hexes), under) >= 2.6) return r;
    if (contrast(roleHex(r, hexes), under) > contrast(roleHex(best, hexes), under)) best = r;
  }
  return best;
}

// Two palette colours that sit well together.
export function randomColours(rng) {
  let first; let second; let r = rng;
  [first, r] = pick(r, PALETTE);
  const partners = PALETTE.filter((c) => contrast(c.hex, first.hex) >= B.minContrastBadge);
  [second, r] = pick(r, partners.length ? partners : PALETTE);
  return [[first.id, second.id], r];
}

const CLEAN_EMBLEMS = LOGO_EMBLEMS;
// Long, flat shapes are harder to fill well, so Surprise me leaves them to the player.
const RANDOM_SHAPES = LOGO_SHAPES.filter((s) => !['ribbon', 'plaque', 'pennant'].includes(s.id));

// Makes a random logo from a handful of proven compositions.
// Returns [logo, colourIds, rng]. `name` is used for initials and banner text.
export function randomLogo(rngIn, name = '') {
  let rng = rngIn;
  let colours; let shape; let art; let roll; let style;
  [colours, rng] = randomColours(rng);
  const hexes = colours.map((id) => PALETTE.find((c) => c.id === id).hex);
  [shape, rng] = pick(rng, RANDOM_SHAPES);
  [art, rng] = pick(rng, CLEAN_EMBLEMS);
  [style, rng] = nextInt(rng, 10);
  [roll, rng] = next(rng);

  const initial = (name.match(/[A-Za-z]/) || ['B'])[0].toUpperCase();
  const emblemRole = bestOn('b1', hexes, ['b2', 'light', 'dark']);
  const trimRole = bestOn('b1', hexes, ['light', 'b2', 'dark']);
  const base = makeLayer('shape', shape.id, { c: 'b1' });
  const emblem = makeLayer('emblem', art, { c: emblemRole, s: shape.fit, y: shape.dy });
  let layers;

  if (style <= 2) {
    // Classic: shape and emblem.
    layers = [base, emblem];
  } else if (style <= 4) {
    // Trimmed: an inner line following the shape.
    layers = [base, makeLayer('accent', 'inset', { c: trimRole }), { ...emblem, s: shape.fit * 0.86 }];
  } else if (style === 5) {
    // Monogram: the brand's initial, underlined.
    layers = [base, { ...emblem, art: `letter_${initial}`, s: shape.fit * 1.05, y: shape.dy - 3 },
      makeLayer('accent', 'underline', { c: trimRole, y: shape.dy + shape.fit * 4, s: shape.fit })];
  } else if (style === 6) {
    // Winged or wreathed: something behind the shape.
    const behind = roll < 0.4 ? 'wings_back' : roll < 0.7 ? 'laurel' : 'burst_back';
    const small = behind === 'burst_back' ? 0.84 : 0.66;
    layers = [makeLayer('accent', behind, { c: 'b2' }), { ...base, s: small }, { ...emblem, s: shape.fit * small, y: shape.dy * small }];
  } else if (style === 7 && shape.round) {
    // Roundel: curved lettering over the emblem.
    const word = name && name.length <= 10 ? name.toUpperCase() : initial;
    layers = [base, makeLayer('accent', 'ring', { c: trimRole, s: 1.14 }),
      { ...emblem, s: shape.fit * 0.62, y: 7 },
      makeLayer('text', '', { text: word, path: 'arc', c: trimRole, s: word.length > 7 ? 0.62 : 0.78, y: 3 })];
  } else if (style === 8) {
    // Crowned or dotted.
    const extra = roll < 0.5 ? 'dots3' : 'chevron_low';
    layers = [base, { ...emblem, s: shape.fit * 0.82, y: shape.dy - 5 }, makeLayer('accent', extra, { c: trimRole, s: shape.fit, y: shape.dy + (extra === 'dots3' ? 2 : 0) })];
  } else {
    // Bannered: the emblem above a band.
    layers = [base, { ...emblem, s: shape.fit * 0.74, y: shape.dy - 9 }, makeLayer('accent', 'bars', { c: trimRole, s: shape.fit * 0.9, y: shape.dy + 2 })];
  }
  // A finish, and on some a pattern or a gold trim, chosen from the picks already made.
  const finish = ['flat', 'gloss', 'metal', 'gloss', 'enamel', 'flat', 'gloss', 'metal', 'enamel', 'gloss'][style];
  if (style === 2 || style === 9) layers[layers.findIndex((l) => l.kind === 'shape')].p = roll < 0.5 ? 'band_top' : 'split_diag';
  if (style === 3 && roll > 0.5) layers[layers.findIndex((l) => l.kind === 'shape')].oc = 'gold';
  if (layers.some((l) => l.p)) layers[layers.findIndex((l) => l.kind === 'shape')].pc = bestOn('b1', hexes, ['b2', 'dark', 'light']) === 'b2' ? 'b1deep' : 'b2';
  return [{ finish, layers: layers.map(clampLayer) }, colours, rng];
}
