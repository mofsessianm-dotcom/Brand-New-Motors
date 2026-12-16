// The curated brand palette. Ids are stored in saves, so never reuse or renumber one.
export const PALETTE = [
  { id: 'red', hex: '#e5484d' },
  { id: 'crimson', hex: '#b3263e' },
  { id: 'orange', hex: '#f76b15' },
  { id: 'amber', hex: '#ffb224' },
  { id: 'yellow', hex: '#f5d90a' },
  { id: 'lime', hex: '#99d52a' },
  { id: 'green', hex: '#30a46c' },
  { id: 'forest', hex: '#1f6e4a' },
  { id: 'teal', hex: '#12a594' },
  { id: 'cyan', hex: '#05a2c2' },
  { id: 'sky', hex: '#3db9f5' },
  { id: 'blue', hex: '#3e63dd' },
  { id: 'navy', hex: '#1f2f6b' },
  { id: 'indigo', hex: '#5b5bd6' },
  { id: 'violet', hex: '#8e4ec6' },
  { id: 'magenta', hex: '#d6409f' },
  { id: 'pink', hex: '#f17ab0' },
  { id: 'brown', hex: '#8d5a3b' },
  { id: 'bronze', hex: '#a18072' },
  { id: 'sand', hex: '#d9c7a0' },
  { id: 'white', hex: '#f4f6fa' },
  { id: 'silver', hex: '#a8b0bd' },
  { id: 'graphite', hex: '#3a4252' },
  { id: 'black', hex: '#14171f' },
];

export const INTERFACE_BG = '#101a2e';

export function paletteHex(id) {
  const c = PALETTE.find((p) => p.id === id);
  return c ? c.hex : PALETTE[0].hex;
}

function channel(v) {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export function mixHex(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const m = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return '#' + m.map((v) => v.toString(16).padStart(2, '0')).join('');
}
