// The player's two brand colours drive the whole interface through two CSS variables,
// --brand-1 and --brand-2. The accent is --brand-1, brightened only if it would be hard to see.
import { BALANCE as B } from '../data/balance.js';
import { INTERFACE_BG, contrast, mixHex } from '../data/palette.js';
import { brandHexes } from '../sim/state.js';

const INK = '#0b1220';
const PAPER = '#ffffff';

export function readableAccent(hex) {
  let c = hex;
  for (let i = 0; i < 12 && contrast(c, INTERFACE_BG) < B.minContrastAccent; i += 1) c = mixHex(c, PAPER, 0.12);
  return c;
}

export const inkOn = (hex) => (contrast(hex, INK) >= contrast(hex, PAPER) ? INK : PAPER);

export function applyTheme(root, state) {
  applyThemeColours(root, brandHexes(state));
}

// True when the accent on screen is brighter than the brand colour itself.
export const accentIsBrightened = (hex) => readableAccent(hex) !== hex;

export function applyThemeColours(root, [one, two]) {
  const accent = readableAccent(one);
  const set = (k, v) => root.style.setProperty(k, v);
  set('--brand-1', one);
  set('--brand-2', two);
  set('--accent', accent);
  set('--on-accent', inkOn(accent));
  set('--on-brand', inkOn(one));
  set('--on-brand-2', inkOn(two));
}
