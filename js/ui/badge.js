// Draws the brand badge. Logos are always drawn in code, because the player designs them.
const OUTLINE = '#0b1220';

const SHAPES = {
  shield: '<path d="M50 6 L88 20 V52 C88 74 70 88 50 95 C30 88 12 74 12 52 V20 Z"/>',
  circle: '<circle cx="50" cy="50" r="43"/>',
  hexagon: '<path d="M50 5 L90 27.5 V72.5 L50 95 L10 72.5 V27.5 Z"/>',
  diamond: '<path d="M50 5 L95 50 L50 95 L5 50 Z"/>',
  squircle: '<rect x="9" y="9" width="82" height="82" rx="24"/>',
};

const EMBLEMS = {
  bolt: '<path d="M57 22 L33 54 H47 L43 78 L67 46 H53 Z"/>',
  star: '<path d="M50 24 L57.6 41.2 L76 43 L62 55.5 L66.2 73.6 L50 64 L33.8 73.6 L38 55.5 L24 43 L42.4 41.2 Z"/>',
  chevron: '<path d="M28 46 L50 29 L72 46 V57 L50 40 L28 57 Z"/><path d="M28 65 L50 48 L72 65 V76 L50 59 L28 76 Z"/>',
  peak: '<path d="M22 70 L42 34 L51 48 L58 40 L78 70 Z"/>',
  wave: '<path d="M24 44 q6.5 -10 13 0 t13 0 t13 0 t13 0" fill="none" stroke-width="7" stroke-linecap="round"/><path d="M24 62 q6.5 -10 13 0 t13 0 t13 0 t13 0" fill="none" stroke-width="7" stroke-linecap="round"/>',
  ring: '<circle cx="50" cy="50" r="19" fill="none" stroke-width="8"/><circle cx="50" cy="50" r="5.5"/>',
  arrow: '<path d="M50 23 L73 50 H59.5 V77 H40.5 V50 H27 Z"/>',
  flame: '<path d="M52 21 C62 34 71 45 67 60 C64 72 57 79 50 79 C43 79 35 72 33 60 C31.5 51 38 46 41 37 C45 41 49 40 52 21 Z"/>',
};

// The badge as SVG content inside a 100 x 100 box.
export function badgeInner(badge, hex1, hex2) {
  const shape = SHAPES[badge.shape] || SHAPES.shield;
  const emblem = EMBLEMS[badge.emblem] || EMBLEMS.bolt;
  return `<g fill="${hex1}" stroke="${OUTLINE}" stroke-width="6" stroke-linejoin="round">${shape}</g>`
    + `<g fill="${hex2}" stroke="${hex2}" stroke-width="0" stroke-linejoin="round">${emblem}</g>`
    + '<path d="M22 30 Q50 14 78 30" fill="none" stroke="#ffffff" stroke-opacity=".22" stroke-width="4" stroke-linecap="round"/>';
}

export function badgeSvg(badge, hex1, hex2) {
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${badgeInner(badge, hex1, hex2)}</svg>`;
}
