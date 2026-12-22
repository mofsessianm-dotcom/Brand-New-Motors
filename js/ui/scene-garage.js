// First drawn version of the garage. Built from separate pieces that are arranged to fit any
// shape of window: the wall and floor stretch, the props keep their proportions.
// A supplied file in assets/art/scenes/ replaces the matching piece.
import { artFile, getSvg, recolour } from '../core/assets.js';
import { brandHexes, dateOf } from '../sim/state.js';
import { weatherFor } from './garage-life.js';
import { renderLogo } from './logo.js';
import { mixHex } from '../data/palette.js';
import { TROPHIES } from '../data/trophies.js';
import { BALANCE as B } from '../data/balance.js';

const MIN_SIGN_TEXT_PX = 15;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Places a piece: the supplied file if there is one, otherwise the drawing.
function piece(name, x, y, w, h, colours, draw) {
  const svg = getSvg('scenes', name);
  if (svg) {
    const inner = recolour(svg, colours[0], colours[1]).replace(/^<svg/, `<svg x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMax meet"`);
    return inner;
  }
  const file = artFile('scenes', name);
  if (file) return `<image href="${file.path}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMax meet"/>`;
  return `<g transform="translate(${x} ${y})">${draw(w, h)}</g>`;
}

// A backdrop that repeats sideways.
function tiled(name, id, y, h, W, tileW, colours, draw) {
  const svg = getSvg('scenes', name);
  const file = artFile('scenes', name);
  if (svg || file) {
    const content = svg
      ? recolour(svg, colours[0], colours[1]).replace(/^<svg/, `<svg width="${tileW}" height="${h}" preserveAspectRatio="none"`)
      : `<image href="${file.path}" width="${tileW}" height="${h}" preserveAspectRatio="none"/>`;
    return `<defs><pattern id="${id}" width="${tileW}" height="${h}" patternUnits="userSpaceOnUse" y="${y}">${content}</pattern></defs>`
      + `<rect x="0" y="${y}" width="${W}" height="${h}" fill="url(#${id})"/>`;
  }
  return draw();
}

// The look: a workshop at night. Dark brick lit in pools by two pendant lamps, a polished concrete
// floor that catches the light, and steel fittings. Edges are soft; light does the drawing.

const wall = (W, floorY, lamps) => `
  <defs>
    <pattern id="gBrick" width="18" height="9" patternUnits="userSpaceOnUse">
      <rect width="18" height="9" fill="#1c1d20"/>
      <rect x=".4" y=".4" width="17.2" height="3.7" rx=".4" fill="#232427"/>
      <rect x="-4.3" y="4.9" width="8.6" height="3.7" rx=".4" fill="#212225"/>
      <rect x="4.9" y="4.9" width="8.2" height="3.7" rx=".4" fill="#252629"/>
      <rect x="13.7" y="4.9" width="8.6" height="3.7" rx=".4" fill="#202124"/>
      <path d="M.4 .7H17.6M4.9 5.2H13.1" stroke="#ffffff" stroke-opacity=".035" stroke-width=".5"/>
    </pattern>
    <linearGradient id="gWallShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".72"/><stop offset=".55" stop-color="#000" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
    <radialGradient id="gPool"><stop offset="0" stop-color="#ffe2b0" stop-opacity=".2"/><stop offset=".5" stop-color="#ffd59a" stop-opacity=".07"/><stop offset="1" stop-color="#ffd59a" stop-opacity="0"/></radialGradient>
    <linearGradient id="gBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c2d31"/><stop offset=".5" stop-color="#1b1c1f"/><stop offset="1" stop-color="#0e0f10"/></linearGradient>
    <linearGradient id="gColumn" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0d0e10"/><stop offset=".3" stop-color="#2b2c30"/><stop offset=".55" stop-color="#1c1d20"/><stop offset="1" stop-color="#0a0b0c"/></linearGradient>
    <linearGradient id="gKick" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2b2f"/><stop offset=".08" stop-color="#1b1c1f"/><stop offset="1" stop-color="#121315"/></linearGradient>
  </defs>
  <rect width="${W}" height="${floorY}" fill="url(#gBrick)"/>
  <rect width="${W}" height="${floorY}" fill="url(#gWallShade)"/>
  ${lamps.map((x) => `<ellipse cx="${x}" cy="${floorY * 0.62}" rx="${floorY * 0.62}" ry="${floorY * 0.55}" fill="url(#gPool)"/>`).join('')}
  ${columns(W, floorY)}
  <rect width="${W}" height="5.2" fill="url(#gBeam)"/>
  <path d="M0 5.2H${W}" stroke="#000" stroke-opacity=".6" stroke-width=".6"/>
  <path d="M0 .8H${W}" stroke="#ffffff" stroke-opacity=".07" stroke-width=".4"/>
  ${Array.from({ length: Math.ceil(W / 12) }, (_, i) => `<circle cx="${i * 12 + 6}" cy="2.6" r=".45" fill="#000" fill-opacity=".5"/><circle cx="${i * 12 + 5.9}" cy="2.5" r=".2" fill="#fff" fill-opacity=".12"/>`).join('')}
  <path d="M0 7.4H${W}" stroke="#2f3034" stroke-width="1.1"/><path d="M0 7H${W}" stroke="#ffffff" stroke-opacity=".08" stroke-width=".3"/>
  <rect y="${floorY - 20}" width="${W}" height="20" fill="url(#gKick)"/>
  <path d="M0 ${floorY - 20}H${W}" stroke="#ffffff" stroke-opacity=".09" stroke-width=".6"/>
  ${Array.from({ length: Math.ceil(W / 30) }, (_, i) => `<path d="M${i * 30 + 15} ${floorY - 19.5}V${floorY}" stroke="#000" stroke-opacity=".45" stroke-width=".5"/>`).join('')}`;

const floor = (W, floorY, lamps) => `
  <defs>
    <linearGradient id="gFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c2d31"/><stop offset=".35" stop-color="#1e1f22"/><stop offset="1" stop-color="#0e0f10"/></linearGradient>
    <radialGradient id="gFloorPool"><stop offset="0" stop-color="#ffe6bd" stop-opacity=".16"/><stop offset="1" stop-color="#ffe6bd" stop-opacity="0"/></radialGradient>
    <linearGradient id="gStreak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe6bd" stop-opacity=".16"/><stop offset="1" stop-color="#ffe6bd" stop-opacity="0"/></linearGradient>
  </defs>
  <rect y="${floorY}" width="${W}" height="${100 - floorY}" fill="url(#gFloor)"/>
  ${lamps.map((x) => `<ellipse cx="${x}" cy="${floorY + 7}" rx="34" ry="7" fill="url(#gFloorPool)"/>`).join('')}
  <path d="M0 ${floorY}H${W}" stroke="#000" stroke-opacity=".7" stroke-width=".8"/>
  <path d="M0 ${floorY + 0.9}H${W}" stroke="#ffffff" stroke-opacity=".06" stroke-width=".5"/>
  <path d="M0 ${floorY + 11}H${W}" stroke="#000" stroke-opacity=".35" stroke-width=".4"/>
  ${lamps.map((x) => `<rect x="${x - 2}" y="${floorY + 1}" width="4" height="${100 - floorY}" fill="url(#gStreak)"/>`).join('')}
  <path d="M${W / 2 - 52} 100L${W / 2 - 41} ${floorY + 2.5}M${W / 2 + 52} 100L${W / 2 + 41} ${floorY + 2.5}" stroke="#d9a93f" stroke-opacity=".5" stroke-width="1.1"/>
  <path d="M${W / 2 - 41} ${floorY + 2.5}H${W / 2 + 41}" stroke="#d9a93f" stroke-opacity=".35" stroke-width=".7"/>
  <ellipse cx="${W * 0.3}" cy="${floorY + 14}" rx="7" ry="1.6" fill="#000" fill-opacity=".35"/><ellipse cx="${W * 0.3 + 3}" cy="${floorY + 14.6}" rx="3" ry=".7" fill="#000" fill-opacity=".3"/>
  <ellipse cx="${W * 0.68}" cy="${floorY + 19}" rx="5" ry="1.1" fill="#000" fill-opacity=".3"/>
  <g transform="translate(${W / 2 - 5} ${floorY + 15})"><rect width="10" height="3" rx=".5" fill="#0b0c0d"/>${[1.5, 3, 4.5, 6, 7.5].map((x) => `<path d="M${x + 0.5} .5V2.5" stroke="#3a3b40" stroke-width=".5"/>`).join('')}<path d="M0 .2H10" stroke="#fff" stroke-opacity=".08" stroke-width=".3"/></g>`;

const door = (w, h) => {
  const slatH = (h - 4) / 9;
  let slats = '';
  for (let i = 0; i < 9; i += 1) {
    const y = 4 + i * slatH;
    slats += `<rect x="3" y="${y}" width="${w - 6}" height="${slatH}" fill="url(#gSlat)"/><path d="M3 ${y + 0.3}H${w - 3}" stroke="#ffffff" stroke-opacity=".12" stroke-width=".4"/>`;
  }
  return `<defs><linearGradient id="gSlat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4c52"/><stop offset=".5" stop-color="#36383d"/><stop offset="1" stop-color="#25262a"/></linearGradient>
    <linearGradient id="gDoorShade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient></defs>
    <rect x="-1" y="0" width="${w + 2}" height="${h}" rx="1" fill="#121315"/>
    <rect x="1" y="1" width="${w - 2}" height="3" fill="#2b2c30"/>
    ${slats}
    <rect x="3" y="4" width="${w - 6}" height="${h - 4}" fill="url(#gDoorShade)"/>
    <rect x="${w / 2 - 4}" y="${h - 5}" width="8" height="2" rx="1" fill="#0d0e10"/>
    <path d="M3 ${h - 0.4}H${w - 3}" stroke="#e9b84d" stroke-opacity=".55" stroke-width=".8" stroke-dasharray="2.4 2.4"/>`;
};

const box = (x, y, w, h, tone) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx=".4" fill="${tone}"/><rect x="${x}" y="${y}" width="${w}" height="${h * 0.22}" rx=".4" fill="#ffffff" fill-opacity=".1"/><path d="M${x + w / 2} ${y}V${y + h * 0.35}" stroke="#000" stroke-opacity=".25" stroke-width=".5"/>`;

// The shelves. Trophies won take the place of the boxes, shelf by shelf (`cups` is how many are shown).
const shelves = (w, h, cups = 0) => `
  <defs><linearGradient id="gUpright" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#55575d"/><stop offset="1" stop-color="#2a2b2f"/></linearGradient></defs>
  <rect x="0" y="0" width="2" height="${h}" fill="url(#gUpright)"/><rect x="${w - 2}" y="0" width="2" height="${h}" fill="url(#gUpright)"/>
  ${[0.28, 0.56, 0.84].map((f) => `<rect x="0" y="${h * f}" width="${w}" height="1.8" fill="#3a3b40"/><path d="M0 ${h * f + 0.2}H${w}" stroke="#ffffff" stroke-opacity=".16" stroke-width=".4"/><rect x="0" y="${h * f + 1.8}" width="${w}" height="1.4" fill="#000" fill-opacity=".35"/>`).join('')}
  ${cups ? '' : `${box(3, h * 0.28 - 8, 9, 8, '#8a6a46')}${box(13.5, h * 0.28 - 6, 8, 6, '#6e5236')}`}
  ${cups > 4 ? '' : box(4, h * 0.56 - 7, 11, 7, '#3d4148')}
  <circle cx="${w - 7}" cy="${h * 0.56 - 5}" r="5" fill="#121315"/><circle cx="${w - 7}" cy="${h * 0.56 - 5}" r="2.6" fill="#5a5c62"/><circle cx="${w - 7}" cy="${h * 0.56 - 5}" r="5" fill="none" stroke="#ffffff" stroke-opacity=".08" stroke-width=".6"/>
  ${cups > 6 ? '' : `${box(3, h * 0.84 - 6, 7, 6, '#6e5236')}${box(11, h * 0.84 - 9, 10, 9, '#8a6a46')}`}`;

// Little cups on the shelves, in the order the trophies were won: four on the top shelf, two beside the
// tyre, three at the bottom. x, y, w, h are the shelves' place in the scene.
const METAL = { gold: ['#f4d77a', '#c08a22'], silver: ['#f2f4f7', '#9aa1ad'], bronze: ['#e8a978', '#a2582a'] };
function shelfCups(x, y, w, h, metals) {
  const slots = [[0.28, 4.6], [0.28, 9.6], [0.28, 14.6], [0.28, 19.6], [0.56, 4.6], [0.56, 9.6], [0.84, 4.6], [0.84, 9.6], [0.84, 14.6]];
  return metals.slice(0, slots.length).map((m, i) => {
    const [f, cx] = slots[i]; const [lit, dark] = METAL[m] || METAL.gold;
    const bx = x + cx; const by = y + h * f;
    return `<g><path d="M${bx - 1.7} ${by - 6.2}h3.4v1.7a1.7 1.7 0 0 1-3.4 0z" fill="${lit}"/><path d="M${bx} ${by - 6.2}h1.7v1.7a1.7 1.7 0 0 1-1.7 1.7z" fill="${dark}" fill-opacity=".6"/>
      <rect x="${bx - 0.35}" y="${by - 2.8}" width=".7" height="1.4" fill="${dark}"/><rect x="${bx - 1.3}" y="${by - 1.4}" width="2.6" height="1.4" rx=".3" fill="#2b2620"/></g>`;
  }).join('');
}
// The metals of the trophies won, oldest first.
function wonMetals(state) {
  const earned = state.trophies ? state.trophies.earned : {};
  return TROPHIES.filter((x) => x.id in earned).sort((a, b) => earned[a.id] - earned[b.id]).map((x) => x.metal).slice(0, B.trophies.shelfShown);
}

// The bench itself: a wooden top on steel legs, with a vice. The tool wall above it is its own piece.
const workbench = (w, h) => `<defs><linearGradient id="gTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6644"/><stop offset="1" stop-color="#5a4029"/></linearGradient></defs>
  <rect x="0" y="${h * 0.56}" width="${w}" height="3.6" rx=".6" fill="url(#gTop)"/><path d="M.5 ${h * 0.56 + 0.4}H${w - 0.5}" stroke="#ffffff" stroke-opacity=".22" stroke-width=".4"/>
  <rect x="0" y="${h * 0.56 + 3.6}" width="${w}" height="1.2" fill="#000" fill-opacity=".4"/>
  <rect x="2.4" y="${h * 0.56 + 3.6}" width="2.2" height="${h * 0.44 - 3.6}" fill="#3a3b40"/><rect x="${w - 4.6}" y="${h * 0.56 + 3.6}" width="2.2" height="${h * 0.44 - 3.6}" fill="#3a3b40"/>
  <rect x="2" y="${h - 6}" width="${w - 4}" height="1.4" fill="#2a2b2f"/>
  <rect x="${w * 0.58}" y="${h * 0.56 - 4.6}" width="8" height="4.6" rx=".5" fill="#9e2b24"/><rect x="${w * 0.58}" y="${h * 0.56 - 4.6}" width="8" height="1.2" rx=".5" fill="#ffffff" fill-opacity=".18"/>
  <rect x="4" y="${h * 0.56 - 3.2}" width="5" height="3.2" fill="#4a4c52"/><rect x="5" y="${h * 0.56 - 5}" width="3" height="1.8" fill="#6a6c72"/><path d="M9 ${h * 0.56 - 2}h3" stroke="#b6bac1" stroke-width=".8"/>`;

const lift = (w, h, tone) => `
  <defs><linearGradient id="gLiftArm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a5c62"/><stop offset="1" stop-color="#26272b"/></linearGradient>
    <linearGradient id="gPost" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${tone}"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
    <radialGradient id="gLiftShadow"><stop offset="0" stop-color="#000" stop-opacity=".7"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
  <ellipse cx="${w / 2}" cy="${h - 1}" rx="${w * 0.6}" ry="3.4" fill="url(#gLiftShadow)"/>
  <rect x="${w * 0.12}" y="${h * 0.38}" width="4.6" height="${h * 0.56}" fill="${tone}"/><rect x="${w * 0.12}" y="${h * 0.38}" width="4.6" height="${h * 0.56}" fill="url(#gPost)"/>
  <rect x="${w * 0.88 - 4.6}" y="${h * 0.38}" width="4.6" height="${h * 0.56}" fill="${tone}"/><rect x="${w * 0.88 - 4.6}" y="${h * 0.38}" width="4.6" height="${h * 0.56}" fill="url(#gPost)"/>
  <rect x="0" y="${h * 0.2}" width="${w}" height="${h * 0.24}" rx="1" fill="url(#gLiftArm)"/>
  <path d="M1 ${h * 0.2 + 0.4}H${w - 1}" stroke="#ffffff" stroke-opacity=".22" stroke-width=".5"/>
  <path d="M2 ${h * 0.44 - 0.8}H${w - 2}" stroke="#e9b84d" stroke-opacity=".7" stroke-width=".9" stroke-dasharray="2 2"/>`;

const lamp = (w, h, floorDrop) => `
  <defs><linearGradient id="gCone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7bd" stop-opacity=".26"/><stop offset="1" stop-color="#ffe7bd" stop-opacity="0"/></linearGradient>
    <radialGradient id="gBulb"><stop offset="0" stop-color="#fffaf0"/><stop offset=".4" stop-color="#ffe3a8" stop-opacity=".9"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
    <linearGradient id="gShade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3b3d42"/><stop offset=".45" stop-color="#6a6c72"/><stop offset="1" stop-color="#1f2023"/></linearGradient></defs>
  <path d="M${w / 2} 0V${h * 0.55}" stroke="#0b0c0d" stroke-width=".7"/>
  <path d="M${w * 0.16} ${h} L${-w * 1.1} ${h + floorDrop} H${w * 2.1} L${w * 0.84} ${h} Z" fill="url(#gCone)"/>
  <path d="M${w * 0.08} ${h} L${w * 0.3} ${h * 0.55} H${w * 0.7} L${w * 0.92} ${h} Z" fill="url(#gShade)"/>
  <ellipse cx="${w / 2}" cy="${h}" rx="${w * 0.5}" ry="${w * 0.22}" fill="url(#gBulb)"/>`;

const tyres = (w, h) => `
  <defs><linearGradient id="gRubber" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c2d31"/><stop offset=".5" stop-color="#16171a"/><stop offset="1" stop-color="#0b0c0d"/></linearGradient></defs>
  ${[0, 1, 2].map((i) => `<rect x="0" y="${h - (i + 1) * (h / 3)}" width="${w}" height="${h / 3}" rx="${h / 6}" fill="url(#gRubber)"/>
    <path d="M${w * 0.2} ${h - (i + 0.5) * (h / 3)}H${w * 0.8}" stroke="#ffffff" stroke-opacity=".07" stroke-width=".8"/>`).join('')}`;

// Steel columns in the wall, every so often.
function columns(W, floorY) {
  let out = '';
  for (let x = 24; x < W - 10; x += 58) out += `<rect x="${x}" y="5" width="3.4" height="${floorY - 5}" fill="url(#gColumn)"/><rect x="${x - 0.6}" y="${floorY - 21}" width="4.6" height="1.4" fill="#2a2b2f"/>`;
  return out;
}

// A night window: the city outside, a few lit windows, and cool light on the frame.
const hash = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
// Rain or snow falling past the window: a pattern one pane tall, drawn twice and slid down by its own height.
function weatherArt(w, h, weather) {
  if (weather === 'clear') return '';
  let drops = '';
  const n = weather === 'snow' ? 16 : 22;
  for (const dy of [-h, 0]) {
    for (let i = 0; i < n; i += 1) {
      const x = hash(i + 7) * (w + 4) - 2; const y = dy + hash(i + 91) * h;
      drops += weather === 'snow'
        ? `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${(0.3 + hash(i + 3) * 0.3).toFixed(2)}" fill="#f4f6fa" fill-opacity="${(0.55 + hash(i) * 0.4).toFixed(2)}"/>`
        : `<path d="M${x.toFixed(2)} ${y.toFixed(2)}l-.7 2.6" stroke="#a8c4df" stroke-opacity="${(0.25 + hash(i) * 0.3).toFixed(2)}" stroke-width=".22" stroke-linecap="round"/>`;
    }
  }
  const settled = weather === 'snow' ? `<path d="M0 ${h - 1.4}Q${w * 0.25} ${h - 2.4} ${w * 0.5} ${h - 1.6}T${w} ${h - 1.8}V${h}H0Z" fill="#e9eef4" fill-opacity=".85"/>` : '';
  return `<g class="wx wx-${weather}" style="--wh:${h.toFixed(2)}px">${drops}</g>${settled}`;
}

const windowArt = (w, h, weather = 'clear') => {
  let city = '';
  let x = -1;
  for (let i = 0; x < w + 2; i += 1) {
    const bw = 3 + hash(i) * 5; const bh = h * (0.28 + hash(i + 40) * 0.42);
    city += `<rect x="${x}" y="${h - bh}" width="${bw}" height="${bh}" fill="${i % 2 ? '#0c1219' : '#101820'}"/>`;
    for (let wy = h - bh + 1.4; wy < h - 1; wy += 2.2) for (let wx = x + 0.8; wx < x + bw - 0.8; wx += 1.6) if (hash(wx * 7 + wy * 13 + i) > 0.72) city += `<rect x="${wx}" y="${wy}" width=".7" height=".9" fill="#ffd38a" fill-opacity="${0.45 + hash(wx + wy) * 0.5}"/>`;
    x += bw + 0.3;
  }
  return `<defs><linearGradient id="gNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1220"/><stop offset=".65" stop-color="#1b2c40"/><stop offset="1" stop-color="#3b4a58"/></linearGradient>
    <clipPath id="gPane"><rect x="1.2" y="1.2" width="${w - 2.4}" height="${h - 2.4}"/></clipPath></defs>
  <rect x="-1.5" y="-1.5" width="${w + 3}" height="${h + 4.5}" rx=".8" fill="#000" fill-opacity=".45"/>
  <rect width="${w}" height="${h}" rx=".6" fill="#2a2b2f"/>
  <g clip-path="url(#gPane)"><rect width="${w}" height="${h}" fill="url(#gNight)"/>
    <circle cx="${w * 0.78}" cy="${h * 0.22}" r="2" fill="#f2efe4"/><circle cx="${w * 0.78}" cy="${h * 0.22}" r="5" fill="#f2efe4" fill-opacity=".08"/>
    ${city}${weatherArt(w, h, weather)}
    <path d="M${w * 0.1} ${h}L${w * 0.45} 0H${w * 0.6}L${w * 0.25} ${h}Z" fill="#ffffff" fill-opacity=".05"/></g>
  <path d="M${w / 2} 1V${h - 1}M1 ${h / 2}H${w - 1}" stroke="#2a2b2f" stroke-width="1.1"/>
  <path d="M1.2 1.4H${w - 1.2}" stroke="#ffffff" stroke-opacity=".14" stroke-width=".35"/>
  <rect x="-1" y="${h}" width="${w + 2}" height="1.6" fill="#3a3b40"/><path d="M-1 ${h + 0.2}H${w + 1}" stroke="#fff" stroke-opacity=".18" stroke-width=".3"/>`;
};

// A pegboard of tools above the bench.
const toolwall = (w, h) => {
  const holes = [];
  for (let yy = 2; yy < h - 1; yy += 2.6) for (let xx = 2; xx < w - 1; xx += 2.6) holes.push(`<circle cx="${xx}" cy="${yy}" r=".32" fill="#000" fill-opacity=".55"/>`);
  const steel = '#b6bac1';
  return `<rect width="${w}" height="${h}" rx=".6" fill="#3a3027"/><rect width="${w}" height="${h}" rx=".6" fill="url(#gTop)" fill-opacity=".35"/>${holes.join('')}
  <path d="M5 2.5v${h * 0.55}" stroke="${steel}" stroke-width="1.3" stroke-linecap="round"/><circle cx="5" cy="${h * 0.55 + 3}" r="1.6" fill="none" stroke="${steel}" stroke-width="1"/>
  <path d="M9 2.5v${h * 0.62}M11.5 2.5v${h * 0.5}M14 2.5v${h * 0.42}" stroke="${steel}" stroke-width="1" stroke-linecap="round"/>
  <path d="M9 ${h * 0.62 + 2.5}v3M11.5 ${h * 0.5 + 2.5}v3M14 ${h * 0.42 + 2.5}v3" stroke="#c8372d" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M${w - 12} 3h7v2.4h-7z" fill="#5b5d63"/><path d="M${w - 8.5} 5.4v${h * 0.5}" stroke="#8a6644" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M${w - 17} 3.5a3 3 0 1 0 0 .1" fill="none" stroke="${steel}" stroke-width=".9"/><path d="M${w - 17} 6.5v${h * 0.45}" stroke="${steel}" stroke-width="1.1" stroke-linecap="round"/>
  <path d="M.3 .5H${w - 0.3}" stroke="#fff" stroke-opacity=".1" stroke-width=".3"/>`;
};

// A rolling tool chest in the brand colour, with chrome drawer pulls.
const chest = (w, h, tone) => {
  const drawers = [0.1, 0.26, 0.42, 0.58, 0.74];
  return `<defs><linearGradient id="gChest" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${mixHex(tone, '#ffffff', 0.18)}"/><stop offset=".5" stop-color="${tone}"/><stop offset="1" stop-color="${mixHex(tone, '#000000', 0.45)}"/></linearGradient></defs>
  <ellipse cx="${w / 2}" cy="${h}" rx="${w * 0.62}" ry="1.4" fill="#000" fill-opacity=".55"/>
  <rect x="0" y="0" width="${w}" height="${h - 2.2}" rx=".8" fill="url(#gChest)"/>
  <rect x="0" y="0" width="${w}" height="1.6" rx=".6" fill="#1b1c1f"/>
  ${drawers.map((f) => `<rect x="1" y="${h * f + 1.2}" width="${w - 2}" height="${h * 0.14}" rx=".4" fill="#000" fill-opacity=".14"/><path d="M1 ${h * f + 1.4}H${w - 1}" stroke="#fff" stroke-opacity=".18" stroke-width=".3"/><rect x="${w * 0.25}" y="${h * f + 1.9}" width="${w * 0.5}" height=".8" rx=".4" fill="#d7dadf"/>`).join('')}
  <circle cx="2" cy="${h - 1}" r="1.2" fill="#111214"/><circle cx="${w - 2}" cy="${h - 1}" r="1.2" fill="#111214"/>`;
};

// An oil drum, and a fire extinguisher on the wall.
const drum = (w, h) => `<defs><linearGradient id="gDrum" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1d3a52"/><stop offset=".35" stop-color="#3d6a8a"/><stop offset="1" stop-color="#0f1f2c"/></linearGradient>
    <linearGradient id="gRed" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e2574c"/><stop offset=".4" stop-color="#b8302a"/><stop offset="1" stop-color="#6e1611"/></linearGradient></defs>
  <ellipse cx="${w * 0.35}" cy="${h}" rx="${w * 0.42}" ry="1.2" fill="#000" fill-opacity=".55"/>
  <rect x="0" y="${h * 0.4}" width="${w * 0.7}" height="${h * 0.6}" rx="1" fill="url(#gDrum)"/>
  <path d="M0 ${h * 0.56}H${w * 0.7}M0 ${h * 0.8}H${w * 0.7}" stroke="#000" stroke-opacity=".35" stroke-width=".7"/>
  <ellipse cx="${w * 0.35}" cy="${h * 0.4}" rx="${w * 0.35}" ry=".9" fill="#4a7899"/>
  <rect x="${w * 0.78}" y="${h * 0.1}" width="${w * 0.2}" height="${h * 0.34}" rx="1" fill="url(#gRed)"/><rect x="${w * 0.82}" y="${h * 0.04}" width="${w * 0.1}" height="${h * 0.07}" fill="#1b1c1f"/>`;

// A framed poster of the brand's own badge.
function poster(w, h, logo, colours) {
  const [one] = colours;
  return `<defs><linearGradient id="gPoster" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${mixHex(one, '#000000', 0.25)}"/><stop offset="1" stop-color="${mixHex(one, '#000000', 0.75)}"/></linearGradient></defs>
  <rect x="-.8" y="-.8" width="${w + 1.6}" height="${h + 2.4}" fill="#000" fill-opacity=".4"/>
  <rect width="${w}" height="${h}" fill="#0f1011"/><rect x="1" y="1" width="${w - 2}" height="${h - 2}" fill="url(#gPoster)"/>
  <path d="M1 ${h * 0.72}L${w - 1} ${h * 0.5}V${h * 0.56}L1 ${h * 0.78}Z" fill="#ffffff" fill-opacity=".1"/>
  ${renderLogo(logo, { colours }).replace('<svg ', `<svg x="${w * 0.18}" y="${h * 0.16}" width="${w * 0.64}" height="${w * 0.64}" `)}
  <path d="M1 1L${w - 1} ${h - 1}" stroke="#ffffff" stroke-opacity=".04" stroke-width="${w}"/>`;
}

// Dust drifting in the lamp light (still when motion is reduced).
const motes = (x, top, bottom) => Array.from({ length: 7 }, (_, i) => {
  const mx = x + (hash(i + x) - 0.5) * 18; const my = top + hash(i * 3 + x) * (bottom - top);
  return `<circle class="mote" cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="${(0.2 + hash(i * 5) * 0.25).toFixed(2)}" fill="#fff3dc" style="animation-delay:-${(hash(i * 9 + x) * 9).toFixed(1)}s"/>`;
}).join('');

// How wide a brand name is in the sign's typeface, for letters one unit high. Measured, because the display
// face is much wider than most and names mix wide and narrow letters. Without a page (the tests) it is a guess.
let ruler = null;
function nameWidth(name) {
  if (typeof document === 'undefined' || !document.createElement) return name.length * 0.78;
  ruler = ruler || document.createElement('canvas').getContext('2d');
  if (!ruler) return name.length * 0.78;
  const face = getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim();
  ruler.font = `800 100px ${face && !face.includes('var(') ? face : 'system-ui, sans-serif'}`;
  return ruler.measureText(name).width / 100;
}

// The sign: a backlit panel in the brand's colours, carrying its badge and name. Its text is never smaller than 15 pixels.
function sign(w, h, brand, colours, px) {
  const [one, two] = colours;
  const font = h * 0.44;
  // On a narrow screen a very long name is squeezed sideways to stay inside the frame.
  const room = w - h * 1.28;
  const fit = nameWidth(brand.name) * font > room ? ` textLength="${room.toFixed(2)}" lengthAdjust="spacingAndGlyphs"` : '';
  return `
  <defs><radialGradient id="gHalo"><stop offset="0" stop-color="${one}" stop-opacity=".38"/><stop offset="1" stop-color="${one}" stop-opacity="0"/></radialGradient>
    <linearGradient id="gSignFace" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26272b"/><stop offset="1" stop-color="#111214"/></linearGradient></defs>
  <ellipse cx="${w / 2}" cy="${h / 2}" rx="${w * 0.75}" ry="${h * 1.6}" fill="url(#gHalo)"/>
  <path d="M${w * 0.18} -${h * 0.5}V0M${w * 0.82} -${h * 0.5}V0" stroke="#0b0c0d" stroke-width=".9"/>
  <rect width="${w}" height="${h}" rx="${h * 0.16}" fill="url(#gSignFace)" stroke="${one}" stroke-width="${Math.max(1, 1.6 / px)}"/>
  <rect x="${h * 0.08}" y="${h * 0.08}" width="${w - h * 0.16}" height="${h * 0.84}" rx="${h * 0.11}" fill="none" stroke="#ffffff" stroke-opacity=".08" stroke-width=".5"/>
  <path d="M${h * 0.98} ${h * 0.84}H${w - h * 0.3}" stroke="${two}" stroke-opacity=".7" stroke-width="${h * 0.04}" stroke-linecap="round"/>
  ${renderLogo(brand.logo, { colours }).replace('<svg ', `<svg x="${h * 0.12}" y="${h * 0.11}" width="${h * 0.78}" height="${h * 0.78}" `)}
  <text x="${h * 0.98}" y="${h * 0.48}" dominant-baseline="central" font-size="${font}" font-weight="800"${fit}
    fill="#f4f1ea" style="font-family: var(--font-display)">${esc(brand.name)}</text>`;
}

// Returns the whole scene as SVG markup for a box of the given pixel size.
export function garageScene(pxW, pxH, state) {
  const u = pxH / 100;             // one scene unit in pixels
  const W = pxW / u;               // scene width in units; height is always 100
  const colours = brandHexes(state);
  const weather = weatherFor(dateOf(state.week).month);
  const floorY = 76;
  const cx = W / 2;

  // Sign: sized so its text stays readable however small the scene is.
  const signH = Math.max(15, MIN_SIGN_TEXT_PX / 0.44 / u);
  const textW = nameWidth(state.brand.name) * signH * 0.44;
  const signW = Math.min(W - 10, signH * 0.98 + textW + signH * 0.32);
  const signY = Math.max(5, signH * 0.4);

  const lampY = signY + signH + 3;
  const liftW = Math.min(74, W * 0.42);
  const lampGap = Math.max(signW / 2 + 12, liftW * 0.36);
  const lampXs = lampY < floorY - 30 ? [cx - lampGap, cx + lampGap].filter((lx) => lx > 8 && lx < W - 8) : [];

  const parts = [];
  parts.push(tiled('garage_wall', 'gWallArt', 0, floorY, W, floorY, colours, () => wall(W, floorY, lampXs)));
  parts.push(tiled('garage_floor', 'gFloorArt', floorY, 100 - floorY, W, (100 - floorY) * 2, colours, () => floor(W, floorY, lampXs)));

  const roomy = W > 170;
  const doorW = 46;
  const doorH = floorY - 24;
  const hasDoor = W > 120;
  const doorX = W - doorW - 6;
  // Windows high on the wall, in the gaps left by the sign and the lamps.
  const signL = cx - signW / 2 - 5; const signR = cx + signW / 2 + 5;
  const gaps = [[6, Math.min(signL, lampXs.length ? lampXs[0] - 9 : signL)], [Math.max(signR, lampXs.length ? lampXs[lampXs.length - 1] + 9 : signR), (hasDoor ? doorX : W) - 6]];
  gaps.forEach(([g0, g1], side) => {
    const room = g1 - g0;
    const ww = Math.min(34, room);
    if (ww < 22) return;
    // With room to spare, a framed poster of the badge hangs beside the window, on the side nearer the sign.
    const withPoster = room >= ww + 20;
    const wx = withPoster ? (side === 0 ? g0 + (room - ww - 17) / 2 : g0 + (room - ww - 17) / 2 + 17) : (g0 + g1) / 2 - ww / 2;
    parts.push(piece('garage_window', wx, 12, ww, Math.min(22, ww * 0.68), colours, (pw, ph) => windowArt(pw, ph, weather)));
    if (withPoster) parts.push(piece('garage_poster', side === 0 ? wx + ww + 5 : wx - 17, 13, 12, 17, colours, (w, h) => poster(w, h, state.brand.logo, colours)));
  });
  if (hasDoor) parts.push(piece('garage_door', doorX, floorY - doorH, doorW, doorH, colours, door));
  const metals = wonMetals(state);
  if (roomy) {
    parts.push(piece('garage_shelves', 6, floorY - 46, 26, 46, colours, (w, h) => shelves(w, h, metals.length)));
    if (metals.length) parts.push(shelfCups(6, floorY - 46, 26, 46, metals));
  }
  const benchX = roomy ? 38 : 6;
  const benchW = Math.min(40, cx - liftW / 2 - benchX - 6);
  if (benchW >= 24) {
    parts.push(piece('garage_workbench', benchX, floorY - 34, benchW, 34, colours, workbench));
    parts.push(piece('garage_toolwall', benchX + 2, floorY - 34, benchW - 4, 34 * 0.44, colours, toolwall));
  }
  // Between the lift and the door: a tool chest, the tyres, a drum and an extinguisher, as room allows.
  let x = cx + liftW / 2 + 5;
  const end = (hasDoor ? doorX : W) - 4;
  if (x + 14 <= end) { parts.push(piece('garage_chest', x, floorY - 22, 14, 22, colours, (w, h) => chest(w, h, mixHex(colours[0], '#1a1b1e', 0.3)))); x += 18; }
  if (W > 150 && x + 12 <= end) { parts.push(piece('garage_tyres', x, floorY - 13, 12, 15, colours, tyres)); x += 15; }
  if (x + 12 <= end) parts.push(piece('garage_drum', x, floorY - 26, 12, 26, colours, drum));

  for (const lx of lampXs) parts.push(piece('garage_lamp', lx - 6, 0, 12, lampY + 7, colours, (w, h) => lamp(w, h, floorY - lampY)));
  parts.push(`<g class="motes">${lampXs.map((lx) => motes(lx, lampY + 10, floorY - 4)).join('')}</g>`);
  parts.push(`<defs><radialGradient id="gVignette" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient></defs><rect width="${W}" height="100" fill="url(#gVignette)" pointer-events="none"/>`);
  parts.push(piece('garage_lift', cx - liftW / 2, floorY - 4, liftW, 20, colours, (w, h) => lift(w, h, mixHex(colours[0], '#2a2b2f', 0.25))));
  parts.push(piece('garage_sign', cx - signW / 2, signY, signW, signH, colours, (w, h) => sign(w, h, state.brand, colours, u)));

  const svg = `<svg viewBox="0 0 ${W.toFixed(2)} 100" width="${pxW}" height="${pxH}" preserveAspectRatio="none" role="img" aria-label="${esc(state.brand.name)}">${parts.join('')}</svg>`;
  // Where the sign sits, in pixels, so the edit button can be placed beside it.
  return { svg, sign: { x: (cx - signW / 2) * u, y: signY * u, w: signW * u, h: signH * u }, lift: { x: (cx - liftW / 2) * u, top: (floorY - 0.5) * u, w: liftW * u },
    shelves: roomy ? { x: 6 * u, y: (floorY - 46) * u, w: 26 * u, h: 46 * u } : null };
}
