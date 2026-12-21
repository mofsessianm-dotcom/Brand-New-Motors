// Character portraits: first code-drawn versions of the `mechanic`, `reviewer` and `host` art slots, each in
// three moods (neutral, happy, worried). A supplied file in assets/art/characters/<who>_<mood>.svg
// (or .webp/.png) is shown instead. Head and shoulders in a round frame, drawn in a 100 x 100 box,
// shaded like the cars: light from the upper left. Pure: returns markup.
import { artFile, getSvg, recolour } from '../core/assets.js';
import { mixHex } from '../data/palette.js';
import { renderLogo } from './logo.js';

let serial = 0;
export const MOODS = ['neutral', 'happy', 'worried'];

// The face: eyes, brows and mouth change with the mood.
function face(mood, { skin, brow, glasses = false }) {
  const shadow = mixHex(skin, '#000000', 0.25);
  const browY = mood === 'happy' ? 37 : 38.5;
  const brows = mood === 'worried'
    ? `<path d="M38.5 38.5L46.5 36M61.5 38.5L53.5 36" stroke="${brow}" stroke-width="2.2" stroke-linecap="round"/>`
    : `<path d="M38.5 ${browY}Q42.5 ${browY - 2.4} 46.5 ${browY}M53.5 ${browY}Q57.5 ${browY - 2.4} 61.5 ${browY}" fill="none" stroke="${brow}" stroke-width="2.2" stroke-linecap="round"/>`;
  const eye = (x) => (mood === 'happy'
    ? `<path d="M${x - 2.6} 44.2Q${x} 41.2 ${x + 2.6} 44.2" fill="none" stroke="#1d1712" stroke-width="2.1" stroke-linecap="round"/>`
    : `<ellipse cx="${x}" cy="43.8" rx="2.1" ry="${mood === 'worried' ? 2.6 : 2.4}" fill="#1d1712"/><circle cx="${x + 0.7}" cy="43" r=".75" fill="#fff"/>`);
  const mouth = mood === 'happy'
    ? `<path d="M43 54Q50 61 57 54Q50 57 43 54Z" fill="#6b2a22"/><path d="M44.6 54.6Q50 56.4 55.4 54.6" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/>`
    : mood === 'worried'
      ? `<path d="M44.5 57Q47 54.6 50 55.8T55.5 55.4" fill="none" stroke="#6b2a22" stroke-width="1.8" stroke-linecap="round"/>`
      : `<path d="M45 55.4Q50 57.2 55 55.4" fill="none" stroke="#6b2a22" stroke-width="1.8" stroke-linecap="round"/>`;
  const lenses = glasses ? `<g fill="#bcd6ea" fill-opacity=".18" stroke="#1d1d20" stroke-width="1.3"><circle cx="42.5" cy="44" r="5"/><circle cx="57.5" cy="44" r="5"/></g><path d="M47.5 43.4Q50 42 52.5 43.4M37.5 43L33.8 41.8M62.5 43L66.2 41.8" fill="none" stroke="#1d1d20" stroke-width="1.2"/><path d="M39.4 41.2L41.4 39.8M54.4 41.2L56.4 39.8" stroke="#fff" stroke-opacity=".7" stroke-width=".8" stroke-linecap="round"/>` : '';
  return `${brows}${eye(42.5)}${eye(57.5)}<path d="M50 45.5L48 51.4Q50 52.4 52 51.4" fill="none" stroke="${shadow}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<ellipse cx="39" cy="51" rx="3" ry="1.8" fill="#e0625a" fill-opacity="${mood === 'happy' ? 0.28 : 0.14}"/><ellipse cx="61" cy="51" rx="3" ry="1.8" fill="#e0625a" fill-opacity="${mood === 'happy' ? 0.28 : 0.14}"/>`
    + mouth + lenses;
}

// The shared bust: background, shoulders in the given clothes, neck, head and ears.
function bust(u, { bg, cloth, skin }) {
  const skinLight = mixHex(skin, '#ffffff', 0.18); const skinDark = mixHex(skin, '#000000', 0.22);
  return `<defs><radialGradient id="${u}bg" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="${mixHex(bg, '#ffffff', 0.18)}"/><stop offset="1" stop-color="${mixHex(bg, '#000000', 0.45)}"/></radialGradient>
      <linearGradient id="${u}sk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${skinLight}"/><stop offset=".6" stop-color="${skin}"/><stop offset="1" stop-color="${skinDark}"/></linearGradient>
      <linearGradient id="${u}cl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${mixHex(cloth, '#ffffff', 0.15)}"/><stop offset="1" stop-color="${mixHex(cloth, '#000000', 0.35)}"/></linearGradient>
      <clipPath id="${u}c"><circle cx="50" cy="50" r="48"/></clipPath></defs>
    <circle cx="50" cy="50" r="48" fill="url(#${u}bg)"/>
    <g clip-path="url(#${u}c)">
      <path d="M12 102C13 82 28 73 50 73C72 73 87 82 88 102Z" fill="url(#${u}cl)"/>
      <path d="M42.5 60H57.5V74C54 78 46 78 42.5 74Z" fill="${skinDark}"/>
      <ellipse cx="32.6" cy="45.5" rx="3.6" ry="5" fill="${skin}"/><ellipse cx="67.4" cy="45.5" rx="3.6" ry="5" fill="${skinDark}"/>
      <path d="M50 23C61.5 23 68 31 68 43C68 55.5 60.5 65 50 65C39.5 65 32 55.5 32 43C32 31 38.5 23 50 23Z" fill="url(#${u}sk)"/>
      <path d="M62 30C67 36 68.5 48 64 57C61 62 56 64.6 52 65C60 60 64 50 62 30Z" fill="#000" fill-opacity=".08"/>`;
}

function drawMechanic(mood, [one, two], logo) {
  serial += 1;
  const u = `pm${serial}`;
  const skin = '#c68b5e'; const hair = '#3b2a20';
  const cap = one; const overalls = mixHex(one, '#1d2026', 0.35);
  const badge = logo ? renderLogo(logo, { colours: [one, two] }).replace('<svg ', '<svg x="45.6" y="19" width="8.8" height="8.8" ') : '';
  return `<svg viewBox="0 0 100 100" aria-hidden="true" class="portrait">${bust(u, { bg: mixHex(one, '#2a2b30', 0.55), cloth: overalls, skin })}
      <path d="M33 38C32 30 34 26 36 25L64 25C66 26 68 30 67 38C64 33 58 31 50 31C42 31 36 33 33 38Z" fill="${hair}"/>
      <path d="M30.5 31C30.5 18 39 13 50 13C61 13 69.5 18 69.5 31Z" fill="${cap}"/>
      <path d="M30.5 31C30.5 18 39 13 50 13C55 13 59 14 62 16C52 15 40 18 36 31Z" fill="#fff" fill-opacity=".14"/>
      <path d="M28 31.5Q50 26.5 74 32.5Q73 36.5 70 35Q50 30.6 31 35Q27.6 35 28 31.5Z" fill="${mixHex(cap, '#000000', 0.35)}"/>
      ${badge}
      <ellipse cx="61.5" cy="55.5" rx="2.2" ry="1.2" fill="#2b2420" fill-opacity=".16" transform="rotate(-20 61.5 55.5)"/>
      ${face(mood, { skin, brow: hair })}
      <path d="M36 76L50 88L64 76" fill="none" stroke="${mixHex(overalls, '#000000', 0.35)}" stroke-width="2"/>
      <path d="M28 82L39 78L41 102H27Z" fill="${mixHex(overalls, '#ffffff', 0.08)}"/><path d="M72 82L61 78L59 102H73Z" fill="${mixHex(overalls, '#000000', 0.15)}"/>
      <rect x="55" y="86" width="12" height="7" rx="1.5" fill="${two}"/>
      <path d="M22 80C26 76 32 76 34 80L31 96C27 94 23 90 22 80Z" fill="#b8302a"/><path d="M24 82L32 81" stroke="#fff" stroke-opacity=".35" stroke-width=".8"/>
    </g></svg>`;
}

function drawReviewer(mood) {
  serial += 1;
  const u = `pr${serial}`;
  const skin = '#e9c3a1'; const hair = '#8b8178';
  return `<svg viewBox="0 0 100 100" aria-hidden="true" class="portrait">${bust(u, { bg: '#3a4f63', cloth: '#7a4f2c', skin })}
      <path d="M31.6 44C29 26 38 18.5 50.5 18.5C63 18.5 71 26 68.6 44C67 36 64 30.5 57 28.5C52 31 44 32 38 31C35 34 33 38 31.6 44Z" fill="${hair}"/>
      <path d="M38 31C44 32 52 31 57 28.5C51 26 43 26.5 38 31Z" fill="#fff" fill-opacity=".2"/>
      ${face(mood, { skin, brow: mixHex(hair, '#000000', 0.3), glasses: true })}
      <path d="M34 74L42 70L50 82L58 70L66 74L58 90H42Z" fill="#d9cdb8"/>
      <path d="M40 72L50 84L60 72" fill="none" stroke="#a38f6f" stroke-width="1.4" stroke-dasharray="2 2"/>
      <path d="M26 82L41 74L46 102H24Z" fill="#8c5d36"/><path d="M74 82L59 74L54 102H76Z" fill="#5e3c20"/>
      <path d="M28 84L40 77" stroke="#fff" stroke-opacity=".18" stroke-width="1.2"/>
      <rect x="62" y="86" width="13" height="16" rx="1.4" fill="#f1ece2" transform="rotate(-12 68 94)"/><path d="M64 90H73M64 93H72M64 96H70" stroke="#9a948a" stroke-width=".7" transform="rotate(-12 68 94)"/>
    </g></svg>`;
}

// The awards-night host: dark stage suit, gold bow tie, swept hair and a microphone.
function drawHost(mood) {
  serial += 1;
  const u = `ph${serial}`;
  const skin = '#a8714b'; const hair = '#1f1a17';
  return `<svg viewBox="0 0 100 100" aria-hidden="true" class="portrait">${bust(u, { bg: '#4a2f55', cloth: '#22252d', skin })}
      <path d="M31.5 41C30 25 39 17 51 17C63 17 70.5 24 68.5 41C66 32 61 27 53 26.5C46 30 38 31 31.5 41Z" fill="${hair}"/>
      <path d="M46 21C53 18.5 62 20 66 26C60 23 53 22.5 46 21Z" fill="#fff" fill-opacity=".22"/>
      ${face(mood, { skin, brow: hair })}
      <path d="M42 72L50 84L58 72L56 102H44Z" fill="#f4f1ea"/>
      <path d="M43.5 76L50 79.5L56.5 76L56.5 82L50 79.5L43.5 82Z" fill="#e2b13c"/><circle cx="50" cy="79.5" r="1.6" fill="#b8862a"/>
      <path d="M24 84L42 72L48 102H22Z" fill="#2c3039"/><path d="M76 84L58 72L52 102H78Z" fill="#1a1c22"/>
      <path d="M30 82L41 75" stroke="#fff" stroke-opacity=".14" stroke-width="1.2"/>
      <path d="M66 92L74 66" stroke="#1d1f24" stroke-width="3.2" stroke-linecap="round"/><ellipse cx="74.8" cy="62.8" rx="4" ry="5" fill="#8a909b" transform="rotate(18 74.8 62.8)"/>
      <path d="M72 60.5L77.5 62M71.6 63L77 64.6" stroke="#5a606b" stroke-width=".7" transform="rotate(18 74.8 62.8)"/>
    </g></svg>`;
}

/**
 * A character's portrait.
 * @param who      'mechanic', 'reviewer' or 'host'
 * @param mood     'neutral', 'happy' or 'worried'
 * @param colours  the brand colours, for the mechanic's cap and overalls (and a supplied file's markers)
 * @param logo     the brand logo, for the mechanic's cap badge
 */
export function portrait(who, mood = 'neutral', { colours = ['#f76b15', '#f4f6fa'], logo = null } = {}) {
  const m = MOODS.includes(mood) ? mood : 'neutral';
  const name = `${who}_${m}`;
  const svg = getSvg('characters', name);
  if (svg) return recolour(svg, colours[0], colours[1]);
  const file = artFile('characters', name);
  if (file) return `<img src="${file.path}" alt="" draggable="false" class="portrait">`;
  if (who === 'reviewer') return drawReviewer(m);
  if (who === 'host') return drawHost(m);
  return drawMechanic(m, colours, logo);
}
