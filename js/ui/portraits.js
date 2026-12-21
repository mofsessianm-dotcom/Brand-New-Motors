// Character portraits: first code-drawn versions of the character art slots (the mechanic, the road tester,
// the host, the banker, the investor, the inspector, the shopkeeper, the crash-test dummy, the eight star
// hires and the eight buyer groups), each in three moods (neutral, happy, worried; the dummy's worried face
// is dizzy). A supplied file in assets/art/characters/<who>_<mood>.svg (or .webp/.png) is shown instead. Head and shoulders in a round frame, drawn in a 100 x 100 box,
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
function bust(u, { bg, cloth, skin, behind = '' }) {
  const skinLight = mixHex(skin, '#ffffff', 0.18); const skinDark = mixHex(skin, '#000000', 0.22);
  return `<defs><radialGradient id="${u}bg" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="${mixHex(bg, '#ffffff', 0.18)}"/><stop offset="1" stop-color="${mixHex(bg, '#000000', 0.45)}"/></radialGradient>
      <linearGradient id="${u}sk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${skinLight}"/><stop offset=".6" stop-color="${skin}"/><stop offset="1" stop-color="${skinDark}"/></linearGradient>
      <linearGradient id="${u}cl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${mixHex(cloth, '#ffffff', 0.15)}"/><stop offset="1" stop-color="${mixHex(cloth, '#000000', 0.35)}"/></linearGradient>
      <clipPath id="${u}c"><circle cx="50" cy="50" r="48"/></clipPath></defs>
    <circle cx="50" cy="50" r="48" fill="url(#${u}bg)"/>
    <g clip-path="url(#${u}c)">${behind}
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
  // The cap badge is far too small for lettering, so it shows the badge without its text.
  const badge = logo ? renderLogo({ ...logo, layers: logo.layers.filter((l) => l.kind !== 'text') }, { colours: [one, two] }).replace('<svg ', '<svg x="45.6" y="19" width="8.8" height="8.8" ') : '';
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

// ---------- Everyone else: one drawer with hair, headwear, clothes and extras to choose from ----------
const HAIR = {
  short: (c) => `<path d="M31.6 42C29.5 27 38 18.5 50 18.5C62 18.5 70.5 27 68.4 42C67 35 64.5 30 59 28C52 31 43 31.5 37 30C34.5 33 32.6 37 31.6 42Z" fill="${c}"/><path d="M40 22C45 20 54 19.6 60 22C54 21.4 46 21.6 40 22Z" fill="#fff" fill-opacity=".22"/>`,
  buzz: (c) => `<path d="M32.2 40C31 28 39 21.5 50 21.5C61 21.5 69 28 67.8 40C66 33 61 29.5 50 29.5C39 29.5 34 33 32.2 40Z" fill="${c}" fill-opacity=".9"/>`,
  side: (c) => `<path d="M31.5 41C29.5 25 39 17.5 51 17.5C63 17.5 71 25 68.5 41C67.5 33 65 28.5 60 26.5C53 28 47 26 44 23.5C41 28 36 31 31.5 41Z" fill="${c}"/><path d="M44 23.5C49 20 58 19.6 64 23" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.2" stroke-linecap="round"/>`,
  swept: (c) => `<path d="M31.5 41C30 25 39 17 51 17C63 17 70.5 24 68.5 41C66 32 61 27 53 26.5C46 30 38 31 31.5 41Z" fill="${c}"/><path d="M46 21C53 18.5 62 20 66 26C60 23 53 22.5 46 21Z" fill="#fff" fill-opacity=".22"/>`,
  curly: (c) => `<g fill="${c}"><circle cx="34" cy="36" r="5.6"/><circle cx="36.5" cy="28" r="6.4"/><circle cx="43" cy="22" r="6.8"/><circle cx="51" cy="20" r="7"/><circle cx="59" cy="22.4" r="6.8"/><circle cx="64.5" cy="28.5" r="6.2"/><circle cx="66.4" cy="36" r="5.4"/><path d="M33 38C38 31 45 29 50 29C56 29 62 31 67 38L66 28H34Z"/></g><g fill="#fff" fill-opacity=".16"><circle cx="42" cy="20" r="2.4"/><circle cx="50" cy="18" r="2.2"/></g>`,
  bun: (c) => `<circle cx="50" cy="15" r="6.6" fill="${c}"/><path d="M31.8 41C30 26 38.5 19 50 19C61.5 19 70 26 68.2 41C66.6 33.5 63 29 57 27.5C51 29.5 43 29.8 37.5 28.6C35 32 33 36 31.8 41Z" fill="${c}"/><path d="M47 12.5C49 11.6 52 11.8 53.6 13" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1"/>`,
  long: (c) => `<path d="M32 41C31 27 39 20 50 20C61 20 69 27 68 41C64 31.5 57 28 50 28.4C43 28 36.5 31.5 32 41Z" fill="${c}"/><path d="M41 23C46 21 54 21 59 23" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.1"/>`,
  ponytail: (c) => HAIR.short(c),
  bald: (c) => `<path d="M32.4 46C31.6 40 32 36 33.4 33.6C34.4 37.6 34.8 42 34.6 46Z" fill="${c}"/><path d="M67.6 46C68.4 40 68 36 66.6 33.6C65.6 37.6 65.2 42 65.4 46Z" fill="${c}"/><ellipse cx="44" cy="28" rx="6" ry="3" fill="#fff" fill-opacity=".18" transform="rotate(-18 44 28)"/>`,
};
// Hair that falls behind the head and shoulders.
const HAIR_BEHIND = {
  long: (c) => `<path d="M30.5 40C28.5 22 38.5 15.5 50 15.5C61.5 15.5 71.5 22 69.5 40L72 73C66 78 59 76 57.5 69H42.5C41 76 34 78 28 73Z" fill="${mixHex(c, '#000000', 0.12)}"/>`,
  ponytail: (c) => `<path d="M63 27C75 29 79 46 72 62C70 66 66 67 65 64C70 54 70 42 63 33Z" fill="${mixHex(c, '#000000', 0.1)}"/>`,
};
const HEADWEAR = {
  hardhat: (c) => `<path d="M29 34C29 20.5 38.5 13 50 13C61.5 13 71 20.5 71 34Z" fill="${c}"/><path d="M45 13.6C47 20 47.4 27 47 34M55 13.6C53 20 52.6 27 53 34" stroke="${mixHex(c, '#000000', 0.18)}" stroke-width="1.2" fill="none"/><path d="M31 30C32 20 40 15 48 14.4C40 18 34 24 33 31Z" fill="#fff" fill-opacity=".35"/><path d="M25 34Q50 29.5 75 34L74.5 37.5Q50 33.4 25.5 37.5Z" fill="${mixHex(c, '#000000', 0.12)}"/>`,
  beanie: (c) => `<circle cx="50" cy="12" r="3.6" fill="${mixHex(c, '#ffffff', 0.35)}"/><path d="M30.5 34C30 21 39 14 50 14C61 14 70 21 69.5 34Z" fill="${c}"/><path d="M36 17.6V32M43 15V32M50 14.2V32M57 15V32M64 17.6V32" stroke="${mixHex(c, '#000000', 0.2)}" stroke-width=".9"/><rect x="29" y="30.5" width="42" height="7" rx="3.2" fill="${mixHex(c, '#000000', 0.18)}"/><path d="M31 32H69" stroke="#fff" stroke-opacity=".18" stroke-width=".8"/>`,
  headset: (c) => `<path d="M31.4 44C30 24 39.5 15.5 50 15.5C60.5 15.5 70 24 68.6 44" fill="none" stroke="#24262b" stroke-width="2.6"/><rect x="28" y="39.5" width="6.4" height="11" rx="2.6" fill="#24262b"/><rect x="65.6" y="39.5" width="6.4" height="11" rx="2.6" fill="#24262b"/><path d="M31 49C31 56 36 59.5 43 59" fill="none" stroke="#24262b" stroke-width="1.6"/><circle cx="43.6" cy="59" r="1.9" fill="${c}"/>`,
};
// Clothes over the shoulders. Each takes the main cloth colour and an accent.
const CLOTHES = {
  suit: (c, a, shirt = '#f2f4f7') => `<path d="M42 72L50 84L58 72L56 102H44Z" fill="${shirt}"/>${a ? `<path d="M48.2 76.5H51.8L53 80.5L50 97L47 80.5Z" fill="${a}"/><path d="M48.2 76.5H51.8L51 79H49Z" fill="#000" fill-opacity=".2"/>` : '<path d="M45 73L50 79L55 73" fill="none" stroke="#c9ccd1" stroke-width="1"/>'}<path d="M24 84L42 72L48 102H22Z" fill="${mixHex(c, '#ffffff', 0.06)}"/><path d="M76 84L58 72L52 102H78Z" fill="${mixHex(c, '#000000', 0.16)}"/><path d="M42 72L45.5 86L40 84Z" fill="${mixHex(c, '#000000', 0.3)}"/><path d="M58 72L54.5 86L60 84Z" fill="${mixHex(c, '#000000', 0.35)}"/><path d="M30 82L41 75" stroke="#fff" stroke-opacity=".14" stroke-width="1.2"/>`,
  turtleneck: (c, a) => `<path d="M40.5 69Q50 73.5 59.5 69L60.5 78Q50 82.5 39.5 78Z" fill="${mixHex(c, '#ffffff', 0.08)}"/><path d="M41 72Q50 76 59 72M40.6 75Q50 79 59.4 75" fill="none" stroke="#000" stroke-opacity=".22" stroke-width=".7"/>${a ? `<path d="M22 86L39 76L45 102H20Z" fill="${a}"/><path d="M78 86L61 76L55 102H80Z" fill="${mixHex(a, '#000000', 0.18)}"/><path d="M39 76L43 88L37.6 86Z" fill="${mixHex(a, '#000000', 0.25)}"/><path d="M61 76L57 88L62.4 86Z" fill="${mixHex(a, '#000000', 0.32)}"/>` : ''}`,
  hivis: (c, a) => `<path d="M42 72L50 82L58 72L57 102H43Z" fill="${a || '#3c6e9e'}"/><path d="M45 73L50 79L55 73" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="1"/><path d="M21 86L41 73L45 102H19Z" fill="${c}"/><path d="M79 86L59 73L55 102H81Z" fill="${mixHex(c, '#000000', 0.1)}"/><path d="M21.6 92.5L43.2 87.5M22.6 98L44 93M78.4 92.5L56.8 87.5M77.4 98L56 93" stroke="#d9dde3" stroke-width="2.4"/><path d="M21.6 92.5L43.2 87.5M78.4 92.5L56.8 87.5" stroke="#fff" stroke-opacity=".7" stroke-width=".6"/>`,
  labcoat: (c, a) => `<path d="M42 72L50 83L58 72L56 102H44Z" fill="${a || '#9fb6cc'}"/><path d="M45 73L50 79L55 73" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="1"/><path d="M23 84L41 71.5L47 102H21Z" fill="#eef1f4"/><path d="M77 84L59 71.5L53 102H79Z" fill="#d3d8de"/><path d="M41 71.5L44.6 86L39 84Z" fill="#c4cad1"/><path d="M59 71.5L55.4 86L61 84Z" fill="#b8bfc7"/><rect x="62" y="88" width="9" height="8" rx="1" fill="#c4cad1"/><path d="M64.6 84V90M67.4 85V90" stroke="#2f5d8a" stroke-width="1.3" stroke-linecap="round"/>`,
  hoodie: (c, a) => `<path d="M33 75C35 66 65 66 67 75C61 80 39 80 33 75Z" fill="${mixHex(c, '#000000', 0.22)}"/><path d="M38 75C41 70 59 70 62 75C57 77.6 43 77.6 38 75Z" fill="${mixHex(c, '#000000', 0.42)}"/><path d="M45.5 77V90M54.5 77V90" stroke="${a || '#e8e8e8'}" stroke-width="1.2" stroke-linecap="round"/><circle cx="45.5" cy="90.6" r="1.1" fill="${a || '#e8e8e8'}"/><circle cx="54.5" cy="90.6" r="1.1" fill="${a || '#e8e8e8'}"/><path d="M38 95H62V102H38Z" fill="${mixHex(c, '#000000', 0.12)}"/>`,
  jumper: (c, a) => `<path d="M40.5 71.5Q50 79.5 59.5 71.5" fill="none" stroke="${mixHex(c, '#000000', 0.25)}" stroke-width="3.2"/><path d="M40.5 71.5Q50 79.5 59.5 71.5" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width=".8"/>${a ? `<path d="M41 72.6Q50 76.5 59 72.6" fill="none" stroke="${a}" stroke-width="1.4"/>` : ''}<path d="M24 92L36 89M76 92L64 89" stroke="#000" stroke-opacity=".12" stroke-width=".8"/>`,
  racing: (c, a) => `<path d="M40 70.5H60V77Q50 79.5 40 77Z" fill="${mixHex(c, '#000000', 0.25)}"/><path d="M40 73H60" stroke="${a || '#ffffff'}" stroke-width="1"/><path d="M50 79V102" stroke="#20242a" stroke-width="1.2"/><path d="M27 80L35 77L37 102H29Z" fill="${a || '#ffffff'}"/><path d="M73 80L65 77L63 102H71Z" fill="${a || '#ffffff'}" fill-opacity=".85"/><rect x="53" y="84" width="9" height="5.5" rx="1" fill="#f4f4f2"/><path d="M54.6 86.7H60.4" stroke="#20242a" stroke-width=".9"/>`,
  leather: (c, a) => `<path d="M42 72L50 80L58 72L56 102H44Z" fill="${a || '#2a2d33'}"/><path d="M24 84L42 71L49 102H22Z" fill="${mixHex(c, '#ffffff', 0.08)}"/><path d="M76 84L58 71L51 102H78Z" fill="${mixHex(c, '#000000', 0.18)}"/><path d="M42 71L38 82L45 84Z" fill="${mixHex(c, '#000000', 0.3)}"/><path d="M58 71L62 82L55 84Z" fill="${mixHex(c, '#000000', 0.38)}"/><path d="M49.4 84V102" stroke="#c9ccd1" stroke-width="1" stroke-dasharray="1.2 .8"/><path d="M28 84L40 77" stroke="#fff" stroke-opacity=".22" stroke-width="1.4"/>`,
  outdoor: (c, a) => `<path d="M38 71C40 66.5 60 66.5 62 71L61 79Q50 82 39 79Z" fill="${mixHex(c, '#000000', 0.15)}"/><path d="M50 72V102" stroke="${a || '#20242a'}" stroke-width="1.3"/><path d="M15 90Q50 84 85 90M13 97Q50 91 87 97M20 83.5Q50 78.5 80 83.5" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="1"/><path d="M20 83Q35 80 44 80" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="1"/>`,
  cardigan: (c, a) => `<path d="M42 72L50 90L58 72L57 102H43Z" fill="${a || '#e8e2d4'}"/><path d="M43.5 72.5L47 77L50 73.6L53 77L56.5 72.5" fill="#f4f1ea" stroke="#c9c2b2" stroke-width=".6"/><path d="M42 72L50 90L48 102" fill="none" stroke="${mixHex(c, '#000000', 0.3)}" stroke-width="1.6"/><path d="M58 72L50 90L52 102" fill="none" stroke="${mixHex(c, '#000000', 0.3)}" stroke-width="1.6"/><circle cx="48.6" cy="94" r="1" fill="#d8c9a4"/><circle cx="48" cy="99" r="1" fill="#d8c9a4"/>`,
  apron: (c, a) => `<path d="M43 72L50 79L57 72" fill="none" stroke="#b6ae9c" stroke-width="1.2"/><path d="M37 81Q50 79 63 81L64 102H36Z" fill="${a || '#2f6b4f'}"/><path d="M37 81L33 74M63 81L67 74" stroke="${a || '#2f6b4f'}" stroke-width="2.6" stroke-linecap="round"/><rect x="45" y="88" width="10" height="7" rx="1" fill="${mixHex(a || '#2f6b4f', '#000000', 0.2)}"/><path d="M38 82Q50 80.6 62 82" stroke="#fff" stroke-opacity=".18" stroke-width=".8" fill="none"/>`,
};
const EXTRAS = {
  glasses: () => '',
  sunglasses: () => `<g fill="#15171b"><path d="M36.6 41.2H48L47 47.4C46.5 49 44.6 49.6 42.6 49.6C39.4 49.6 37.6 48 37.2 46Z"/><path d="M52 41.2H63.4L62.8 46C62.4 48 60.6 49.6 57.4 49.6C55.4 49.6 53.5 49 53 47.4Z"/></g><path d="M48 42.4Q50 41.4 52 42.4M36.6 41.6L33.6 41M63.4 41.6L66.4 41" stroke="#15171b" stroke-width="1.3" fill="none"/><path d="M39 43L42 42.6M54.4 43L57.4 42.6" stroke="#fff" stroke-opacity=".45" stroke-width=".9" stroke-linecap="round"/>`,
  clipboard: () => `<g transform="rotate(-10 70 92)"><rect x="61" y="82" width="17" height="21" rx="1.6" fill="#8a6a43"/><rect x="63" y="85.5" width="13" height="16" rx=".6" fill="#f4f2ec"/><rect x="66.5" y="80.6" width="6" height="3.4" rx="1" fill="#9aa1aa"/><path d="M65 89H74M65 92H73M65 95H71" stroke="#9a948a" stroke-width=".8"/><path d="M65 98.4L66.6 100L69.6 96.6" fill="none" stroke="#3a8a5a" stroke-width="1"/></g>`,
  pencil: () => '<path d="M66 33L71 46" stroke="#e8b830" stroke-width="2.2" stroke-linecap="round"/><path d="M70.4 44.6L71.6 47.6" stroke="#3a2a1e" stroke-width="2.2" stroke-linecap="round"/>',
  lanyard: (a) => `<path d="M43 74L49 90M57 74L51 90" stroke="${a || '#3a7bd5'}" stroke-width="1.4"/><rect x="46" y="89" width="8" height="10" rx="1" fill="#f4f4f2"/><rect x="47.4" y="90.6" width="5.2" height="3.6" rx=".5" fill="${a || '#3a7bd5'}"/><path d="M47.4 96H52.6" stroke="#9a9a9a" stroke-width=".7"/>`,
  leaf: () => '<path d="M60 84C66 82 69 86 67.6 90.6C62.6 92 59 89 60 84Z" fill="#4caf6a"/><path d="M60.6 84.8L66.8 90" stroke="#2c7a46" stroke-width=".7"/>',
  coffee: () => '<rect x="64" y="86" width="11" height="14" rx="1.6" fill="#f2ede4"/><rect x="63.4" y="84" width="12.2" height="3.4" rx="1" fill="#3a2e28"/><rect x="64" y="91" width="11" height="4.6" fill="#8a5a3b"/><path d="M66 82Q67 79 66 77M70 82Q71 79 70 77" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".8" stroke-linecap="round"/>',
  scarf: (a) => `<path d="M38 71Q50 79 62 71L63 77Q50 85 37 77Z" fill="${a || '#c98a2b'}"/><path d="M55 78L60 98L53 99L51 80Z" fill="${mixHex(a || '#c98a2b', '#000000', 0.15)}"/><path d="M39 74Q50 81 61 74" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width=".8"/>`,
  headphones: () => '<path d="M37 76Q50 86 63 76" fill="none" stroke="#24262b" stroke-width="2.4"/><ellipse cx="37" cy="77" rx="4.4" ry="3.4" fill="#2e3036"/><ellipse cx="63" cy="77" rx="4.4" ry="3.4" fill="#2e3036"/><ellipse cx="36" cy="76.2" rx="1.6" ry="1" fill="#fff" fill-opacity=".2"/>',
  earring: () => '<circle cx="32.6" cy="51.6" r="1.3" fill="#e2b13c"/>',
  // Drawn before the face, so the mouth shows through.
  beard: (c) => `<path d="M33.5 49C35 60 41 66 50 66C59 66 65 60 66.5 49C64 55 61 58.6 57.6 58.6C56 52.6 44 52.6 42.4 58.6C39 58.6 36 55 33.5 49Z" fill="${c}"/><path d="M43 53.2C45.4 51.4 48.8 51.6 50 52.8C51.2 51.6 54.6 51.4 57 53.2" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`,
  moustache: (c) => `<path d="M42.6 53.4C45 51.4 48.6 51.6 50 53C51.4 51.6 55 51.4 57.4 53.4C55 54.6 52 54.4 50 53.6C48 54.4 45 54.6 42.6 53.4Z" fill="${c}"/>`,
  child: () => `<g transform="translate(3 -7)"><path d="M14 102C15 96 20 93 27 93C34 93 39 96 40 102Z" fill="#e06a5a"/><circle cx="27" cy="86" r="9.4" fill="#e0ad86"/><path d="M17.8 84C18 77 22 73.6 27.2 73.6C32.4 73.6 36.4 77 36.2 83.2C33 79.6 29.6 78.8 26 79.4C22.4 80 19.8 81.6 17.8 84Z" fill="#6a4a30"/><circle cx="23.8" cy="86" r="1.15" fill="#1d1712"/><circle cx="30.2" cy="86" r="1.15" fill="#1d1712"/><path d="M24.6 90Q27 92.2 29.4 90" fill="none" stroke="#6b2a22" stroke-width="1.1" stroke-linecap="round"/><ellipse cx="22" cy="89" rx="1.7" ry="1" fill="#e0625a" fill-opacity=".3"/><ellipse cx="32" cy="89" rx="1.7" ry="1" fill="#e0625a" fill-opacity=".3"/></g>`,
};

// The people. skin and hair are colours; hair.style picks from HAIR; cloth is the bust colour.
const PEOPLE = {
  banker: { bg: '#2f4a5e', skin: '#d9a47c', hair: ['side', '#2b211b'], cloth: '#2c3e63', clothes: ['suit', '#b8423a'], extras: ['moustache'] },
  investor: { bg: '#5a4630', skin: '#f1c7a5', hair: ['swept', '#c9ccd1'], cloth: '#1f2229', clothes: ['turtleneck', '#a57b52'], glasses: true },
  inspector: { bg: '#3b5a44', skin: '#8a5a3b', hair: ['short', '#1b1512'], cloth: '#d4ec3a', clothes: ['hivis', '#3c6e9e'], head: ['hardhat', '#f2f2ee'], extras: ['clipboard'] },
  shopkeeper: { bg: '#5a4632', skin: '#e2b08a', hair: ['bald', '#9aa0a6'], cloth: '#d9d3c7', clothes: ['apron', '#2f6b4f'], extras: ['pencil', 'moustache:#9aa0a6'] },
  star_calloway: { bg: '#2f4f6b', skin: '#f1c7a5', hair: ['bun', '#7a3b2a'], cloth: '#eef1f4', clothes: ['labcoat', '#9fb6cc'], glasses: true },
  star_marchetti: { bg: '#5b3a4a', skin: '#d9a47c', hair: ['swept', '#1c1714'], cloth: '#2d3037', clothes: ['jumper'], extras: ['scarf:#d9a032', 'beard:#1c1714'] },
  star_kettering: { bg: '#3f4a3a', skin: '#e9c3a1', hair: ['short', '#8b8178'], cloth: '#3a5f86', clothes: ['jumper', '#e2b13c'], glasses: true, extras: ['clipboard'] },
  star_walsh: { bg: '#5a3346', skin: '#a8714b', hair: ['long', '#2b1d16'], cloth: '#7a2f4a', clothes: ['suit', null, '#f4ecef'], extras: ['earring'] },
  star_brennan: { bg: '#5a2f2a', skin: '#f1c7a5', hair: ['buzz', '#a8642e'], cloth: '#c0392b', clothes: ['racing', '#f4f4f2'], extras: ['beard:#a8642e'] },
  star_okafor: { bg: '#2e4760', skin: '#6b4430', hair: ['curly', '#14100e'], cloth: '#34506e', clothes: ['suit', null, '#eef3f8'], extras: ['lanyard:#e2b13c'] },
  star_pemberton: { bg: '#4a4230', skin: '#d9a47c', hair: ['bald', '#c9ccd1'], cloth: '#8a6a43', clothes: ['cardigan'], glasses: true },
  star_reyes: { bg: '#21494a', skin: '#c68b5e', hair: ['ponytail', '#2f2118'], cloth: '#1f8a83', clothes: ['racing', '#f4c542'] },
  buyer_families: { bg: '#4a5a3a', skin: '#e9c3a1', hair: ['long', '#6a4a30'], cloth: '#8aa4c0', clothes: ['jumper', '#f4f1ea'], extras: ['child'] },
  buyer_commuters: { bg: '#334050', skin: '#c68b5e', hair: ['short', '#20180f'], cloth: '#cfd6de', clothes: ['suit', '#2c3e63', '#f2f4f7'], extras: ['headphones', 'coffee'] },
  buyer_thrill: { bg: '#4a2626', skin: '#f1c7a5', hair: ['swept', '#2a1d14'], cloth: '#1d1f24', clothes: ['leather', '#c0392b'], extras: ['sunglasses'] },
  buyer_adventurers: { bg: '#2f4a42', skin: '#d9a47c', hair: ['short', '#5a3a22'], cloth: '#c2622b', clothes: ['outdoor'], head: ['beanie', '#2f5d8a'], extras: ['beard:#5a3a22'] },
  buyer_eco: { bg: '#2f4d33', skin: '#a8714b', hair: ['curly', '#2b1d16'], cloth: '#4f7f4a', clothes: ['jumper', '#e2d9b8'], extras: ['leaf'] },
  buyer_executives: { bg: '#2c2f3a', skin: '#e9c3a1', hair: ['side', '#8b8178'], cloth: '#22252d', clothes: ['suit', '#6b2a6b'], glasses: true },
  buyer_first_timers: { bg: '#3a3550', skin: '#8a5a3b', hair: ['buzz', '#14100e'], cloth: '#e06a3a', clothes: ['hoodie', '#f4f4f2'], extras: ['earring'] },
  buyer_work_crews: { bg: '#4a4030', skin: '#e2b08a', hair: ['short', '#3b2a20'], cloth: '#f08a24', clothes: ['hivis', '#5a6b7a'], head: ['hardhat', '#f2c230'], extras: ['beard:#3b2a20'] },
};
export const PEOPLE_IDS = Object.keys(PEOPLE);

function drawPerson(who, mood) {
  const p = PEOPLE[who];
  serial += 1;
  const u = `pp${serial}`;
  const [style, hairColour] = p.hair;
  const extras = (p.extras || []).map((e) => e.split(':'));
  const extra = (name) => extras.filter(([n]) => n === name).map(([n, c]) => EXTRAS[n](c || (n === 'beard' || n === 'moustache' ? hairColour : undefined))).join('');
  const behind = HAIR_BEHIND[style] ? HAIR_BEHIND[style](hairColour) : '';
  const [kind, accent, shirt] = p.clothes;
  return `<svg viewBox="0 0 100 100" aria-hidden="true" class="portrait">${bust(u, { bg: p.bg, cloth: p.cloth, skin: p.skin, behind })}
      ${HAIR[style](hairColour)}
      ${extra('beard')}
      ${face(mood, { skin: p.skin, brow: style === 'bald' ? mixHex(hairColour, '#000000', 0.35) : mixHex(hairColour, '#000000', 0.2), glasses: !!p.glasses })}
      ${['moustache', 'sunglasses', 'earring', 'pencil'].map(extra).join('')}
      ${p.head ? HEADWEAR[p.head[0]](p.head[1]) : ''}
      ${CLOTHES[kind](p.cloth, accent, shirt)}
      ${['scarf', 'headphones', 'lanyard', 'leaf', 'clipboard', 'coffee', 'child'].map(extra).join('')}
    </g></svg>`;
}

// The crash-test dummy: a yellow head with black and yellow markers, hinged jaw, button eyes. Dizzy, not worried.
function drawDummy(mood) {
  serial += 1;
  const u = `pd${serial}`;
  const yellow = '#f2c230'; const dark = '#24262b';
  const marker = (x, y, r) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="${yellow}" stroke="${dark}" stroke-width=".8"/><path d="M0 ${-r}A${r} ${r} 0 0 1 ${r} 0H0ZM0 ${r}A${r} ${r} 0 0 1 ${-r} 0H0Z" fill="${dark}"/></g>`;
  const eyes = mood === 'worried'
    ? '<path d="M42.5 44m-3.4 0a3.4 3.4 0 1 0 6.8 0a2.4 2.4 0 1 0 -4.8 0a1.4 1.4 0 1 0 2.8 0" fill="none" stroke="#24262b" stroke-width="1.1"/><path d="M57.5 44m-3.4 0a3.4 3.4 0 1 0 6.8 0a2.4 2.4 0 1 0 -4.8 0a1.4 1.4 0 1 0 2.8 0" fill="none" stroke="#24262b" stroke-width="1.1"/>'
    : mood === 'happy'
      ? '<path d="M39.6 45Q42.5 41.6 45.4 45M54.6 45Q57.5 41.6 60.4 45" fill="none" stroke="#24262b" stroke-width="2" stroke-linecap="round"/>'
      : '<circle cx="42.5" cy="44" r="3" fill="#24262b"/><circle cx="57.5" cy="44" r="3" fill="#24262b"/><circle cx="43.4" cy="43" r=".9" fill="#fff"/><circle cx="58.4" cy="43" r=".9" fill="#fff"/>';
  const mouth = mood === 'happy' ? '<path d="M43 55.5Q50 61 57 55.5" fill="none" stroke="#24262b" stroke-width="1.8" stroke-linecap="round"/>'
    : mood === 'worried' ? '<path d="M44 57Q47 55 50 57T56 57" fill="none" stroke="#24262b" stroke-width="1.6" stroke-linecap="round"/>' : '<path d="M45 56.6H55" stroke="#24262b" stroke-width="1.6" stroke-linecap="round"/>';
  const stars = mood === 'worried' ? `<g fill="#f4e27a"><path d="M30 22l1.2 2.6 2.8.3-2.1 1.9.6 2.8-2.5-1.4-2.5 1.4.6-2.8-2.1-1.9 2.8-.3z"/><path d="M70 18l1 2.2 2.4.3-1.8 1.6.5 2.4-2.1-1.2-2.1 1.2.5-2.4-1.8-1.6 2.4-.3z"/><path d="M52 11l.8 1.8 2 .2-1.5 1.3.4 2-1.7-1-1.7 1 .4-2-1.5-1.3 2-.2z"/></g>` : '';
  return `<svg viewBox="0 0 100 100" aria-hidden="true" class="portrait"><defs><radialGradient id="${u}bg" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#4a5260"/><stop offset="1" stop-color="#1c1f25"/></radialGradient>
      <linearGradient id="${u}y" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe17a"/><stop offset=".6" stop-color="${yellow}"/><stop offset="1" stop-color="#c8951c"/></linearGradient><clipPath id="${u}c"><circle cx="50" cy="50" r="48"/></clipPath></defs>
    <circle cx="50" cy="50" r="48" fill="url(#${u}bg)"/>
    <g clip-path="url(#${u}c)">
      <path d="M14 102C15 83 29 74 50 74C71 74 85 83 86 102Z" fill="url(#${u}y)"/><path d="M42 64H58V76H42Z" fill="#c8951c"/><path d="M42 68H58M42 72H58" stroke="#8f6a14" stroke-width=".8"/>
      <path d="M30 86L40 80M70 86L60 80" stroke="#8f6a14" stroke-width="1"/>${marker(30, 92, 5)}${marker(70, 92, 5)}
      <path d="M50 21C62.5 21 69 30 69 42C69 55 61 64 50 64C39 64 31 55 31 42C31 30 37.5 21 50 21Z" fill="url(#${u}y)"/>
      <path d="M50 21V64" stroke="#8f6a14" stroke-width=".8" stroke-dasharray="2 1.6"/>
      ${marker(31.4, 44, 4.2)}${marker(68.6, 44, 4.2)}
      <path d="M38 52.6Q50 50.6 62 52.6" fill="none" stroke="#8f6a14" stroke-width=".8"/><circle cx="38" cy="52.6" r="1" fill="#8f6a14"/><circle cx="62" cy="52.6" r="1" fill="#8f6a14"/>
      <ellipse cx="43" cy="29" rx="7" ry="3.4" fill="#fff" fill-opacity=".3" transform="rotate(-16 43 29)"/>
      ${eyes}${mouth}${stars}
    </g></svg>`;
}

/**
 * A character's portrait.
 * @param who      'mechanic', 'reviewer', 'host', 'dummy' or one of PEOPLE_IDS
 * @param mood     'neutral', 'happy' or 'worried'
 * @param colours  the brand colours, for the mechanic's cap and overalls (and a supplied file's markers)
 * @param logo     the brand logo, for the mechanic's cap badge
 */
export function portrait(who, mood = 'neutral', { colours = ['#f76b15', '#f4f6fa'], logo = null } = {}) {
  const m = MOODS.includes(mood) ? mood : 'neutral';
  // The dummy's worried face is dizzy, and its file is named so.
  const name = `${who}_${who === 'dummy' && m === 'worried' ? 'dizzy' : m}`;
  const svg = getSvg('characters', name);
  if (svg) return recolour(svg, colours[0], colours[1]);
  const file = artFile('characters', name);
  if (file) return `<img src="${file.path}" alt="" draggable="false" class="portrait">`;
  if (who === 'reviewer') return drawReviewer(m);
  if (who === 'host') return drawHost(m);
  if (who === 'dummy') return drawDummy(m);
  if (PEOPLE[who]) return drawPerson(who, m);
  return drawMechanic(m, colours, logo);
}
