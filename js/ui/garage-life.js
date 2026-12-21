// Life in the garage: Sam the mechanic standing by the lift (working a spanner while a car is being built),
// with a dry one-liner for every tap, and the weather outside the windows through the year.
// The figure is a first code-drawn version of the `mechanic_figure` art slot, in the brand's colours.
import { STRINGS } from '../data/strings.js';
import { BALANCE as B } from '../data/balance.js';
import { mixHex } from '../data/palette.js';
import { artFile, getSvg, recolour } from '../core/assets.js';

/** Sam, full length, in a 40 x 84 box: cap and overalls in the brand colours, a spanner in the right hand. */
export function mechanicFigure([one, two]) {
  const svg = getSvg('characters', 'mechanic_figure');
  if (svg) return recolour(svg, one, two).replace('<svg', '<svg class="mech-fig"');
  const file = artFile('characters', 'mechanic_figure');
  if (file) return `<img src="${file.path}" alt="" draggable="false" class="mech-fig">`;
  const suit = mixHex(one, '#1d2026', 0.35); const suitDark = mixHex(suit, '#000000', 0.3); const suitLight = mixHex(suit, '#ffffff', 0.12);
  const skin = '#c68b5e'; const metal = '#b9c0c8';
  return `<svg viewBox="0 0 40 84" class="mech-fig" aria-hidden="true">
    <ellipse cx="20" cy="81.6" rx="13" ry="2.2" fill="#000" fill-opacity=".38"/>
    <g class="mech-body">
      <path d="M12.6 52L11.8 78.6H18L19.6 57L21.2 78.6H27.4L26.6 52Z" fill="${suitDark}"/>
      <rect x="10.2" y="77" width="8.6" height="4" rx="1.6" fill="#1b1c20"/><rect x="20.8" y="77" width="8.6" height="4" rx="1.6" fill="#1b1c20"/>
      <path d="M11 30.5Q20 26.5 29 30.5L28.2 54.4H11.8Z" fill="${suit}"/>
      <path d="M11 30.5Q14 29 16 28.6L15.4 54.4H11.8Z" fill="#fff" fill-opacity=".08"/>
      <rect x="14.6" y="34" width="10.8" height="9.6" rx="1.6" fill="${suitLight}"/><circle cx="20" cy="38.8" r="2.4" fill="${two}"/>
      <path d="M15 30L15 34M25 30L25 34" stroke="${suitDark}" stroke-width="1.2"/>
      <path d="M11.8 47H28.2" stroke="${suitDark}" stroke-width="1.4"/>
      <path d="M26.6 48.6L31 49.6L29.8 56L26.2 55Z" fill="#b8302a"/>
      <path d="M11.2 31.4Q7.2 40 8.8 49.6" fill="none" stroke="${suit}" stroke-width="4.6" stroke-linecap="round"/><circle cx="8.9" cy="51" r="2.3" fill="${skin}"/>
      <rect x="17.6" y="24.6" width="4.8" height="4.4" fill="${mixHex(skin, '#000000', 0.2)}"/>
      <circle cx="20" cy="19.6" r="7.6" fill="${skin}"/><circle cx="12.6" cy="20.4" r="1.5" fill="${skin}"/><circle cx="27.4" cy="20.4" r="1.5" fill="${mixHex(skin, '#000000', 0.15)}"/>
      <path d="M12.4 17.8C12.4 11 16 8.6 20 8.6C24 8.6 27.6 11 27.6 17.8Z" fill="${one}"/>
      <path d="M12.4 17.8C12.6 12.6 15 10 18 9.2C16 11.4 15 14 15 17.8Z" fill="#fff" fill-opacity=".18"/>
      <path d="M11.6 17.6Q20 15.6 30.4 18.4L30 20Q20 17.8 12.2 19.6Z" fill="${mixHex(one, '#000000', 0.35)}"/>
      <circle cx="17.2" cy="21.2" r=".95" fill="#1d1712"/><circle cx="22.8" cy="21.2" r=".95" fill="#1d1712"/>
      <path d="M17.6 24.2Q20 25.8 22.4 24.2" fill="none" stroke="#6b2a22" stroke-width=".9" stroke-linecap="round"/>
      <g class="mech-arm">
        <path d="M28.8 31.4Q34 37 33.2 44.4" fill="none" stroke="${suit}" stroke-width="4.6" stroke-linecap="round"/>
        <g transform="rotate(-24 33.2 45.6)"><rect x="32.1" y="33.6" width="2.3" height="12" rx="1" fill="${metal}"/><path d="M30.4 31.6A3.1 3.1 0 1 1 36.2 31.6L34.9 33.8H31.7Z" fill="${metal}"/><path d="M32.6 34.4V44" stroke="#fff" stroke-opacity=".5" stroke-width=".5"/></g>
        <circle cx="33.2" cy="45.6" r="2.3" fill="${skin}"/>
        <g class="mech-sparks" stroke="#ffd27a" stroke-width=".8" stroke-linecap="round"><path d="M27.6 27.6L25.4 26"/><path d="M28.6 25.6L27.8 22.8"/><path d="M30.8 25.4L31.6 22.4"/></g>
      </g>
    </g>
  </svg>`;
}

/**
 * What Sam says on the nth tap: every other tap, something about how the brand is doing right now
 * (when there is something to say); otherwise the next line from the general list.
 */
export function quipFor(state, n) {
  const Q = STRINGS.quips;
  const now = [];
  if (state.cash < 0) now.push('broke');
  if (!state.models.length) now.push('empty');
  if (state.models.some((m) => m.queue.length)) now.push('building');
  if (state.factory.lines.length) now.push('factory');
  if (state.cash >= B.quips.richCash) now.push('rich');
  if (state.trophies && Object.keys(state.trophies.earned).length >= B.quips.trophies) now.push('trophies');
  if (state.level >= B.quips.bigLevel) now.push('legend');
  if (now.length && n % 2 === 0) return Q[now[(n / 2) % now.length]];
  return Q.any[Math.floor(n / 2) % Q.any.length];
}

/** The weather outside the garage windows in a given month of the year (1 to 12). */
export const weatherFor = (month) => (month === 12 || month <= 2 ? 'snow' : month === 3 || month === 4 || month === 10 || month === 11 ? 'rain' : 'clear');
