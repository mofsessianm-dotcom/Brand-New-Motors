// First drawn version of the garage. Built from separate pieces that are arranged to fit any
// shape of window: the wall and floor stretch, the props keep their proportions.
// A supplied file in assets/art/scenes/ replaces the matching piece.
import { artFile, getSvg, recolour } from '../core/assets.js';
import { brandHexes } from '../sim/state.js';
import { renderLogo } from './logo.js';
import { inkOn } from './theme.js';

const INK = '#0b1220';
const S = `stroke="${INK}" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"`;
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

const wall = (W, floorY) => `
  <defs><pattern id="gBrick" width="18" height="9" patternUnits="userSpaceOnUse">
    <path d="M0 0H18M0 4.5H18M4.5 0V4.5M13.5 4.5V9" stroke="#232b46" stroke-width=".7" fill="none"/>
  </pattern></defs>
  <rect width="${W}" height="${floorY}" fill="#2a3352"/>
  <rect width="${W}" height="${floorY}" fill="url(#gBrick)"/>
  <rect y="${floorY - 22}" width="${W}" height="22" fill="#1f2743"/>
  <path d="M0 ${floorY - 22}H${W}" stroke="${INK}" stroke-width="1"/>
  <path d="M0 ${floorY - 20.5}H${W}" stroke="#34406a" stroke-width="1"/>`;

const floor = (W, floorY) => `
  <rect y="${floorY}" width="${W}" height="${100 - floorY}" fill="#3a4156"/>
  <path d="M0 ${floorY}H${W}" stroke="${INK}" stroke-width="1.3"/>
  <path d="M0 ${floorY + 1.8}H${W}" stroke="#4b5470" stroke-width="1"/>`;

const door = (w, h) => {
  let slats = '';
  for (let i = 1; i < 6; i += 1) slats += `<path d="M3 ${3 + (i * (h - 3)) / 6}H${w - 3}" stroke="${INK}" stroke-width=".900"/>`;
  return `<rect width="${w}" height="${h}" rx="1.5" fill="#1a2138" ${S}/>
    <rect x="3" y="3" width="${w - 6}" height="${h - 3}" fill="#5b6787" ${S}/>${slats}
    <path d="M4.5 5H${w - 4.5}" stroke="#7684a8" stroke-width="1"/>
    <rect x="${w / 2 - 4}" y="${h - 6}" width="8" height="2.4" rx="1" fill="#1a2138" ${S}/>`;
};

const shelves = (w, h) => `
  <rect width="${w}" height="${h}" fill="none"/>
  <path d="M1 0V${h}M${w - 1} 0V${h}" stroke="${INK}" stroke-width="2.2"/>
  <path d="M1 0V${h}M${w - 1} 0V${h}" stroke="#6b7591" stroke-width="1"/>
  ${[0.28, 0.56, 0.84].map((f) => `<rect x="0" y="${h * f}" width="${w}" height="2.2" fill="#8b6a45" ${S}/>`).join('')}
  <rect x="3" y="${h * 0.28 - 8}" width="9" height="8" fill="#c98a3c" ${S}/>
  <rect x="13.5" y="${h * 0.28 - 6}" width="8" height="6" fill="#a9552f" ${S}/>
  <rect x="4" y="${h * 0.56 - 7}" width="12" height="7" fill="#7c8aa8" ${S}/>
  <circle cx="${w - 7}" cy="${h * 0.56 - 5}" r="5" fill="#22283a" ${S}/><circle cx="${w - 7}" cy="${h * 0.56 - 5}" r="2" fill="#5b6787" ${S}/>
  <rect x="3" y="${h * 0.84 - 6}" width="7" height="6" fill="#a9552f" ${S}/>
  <rect x="11" y="${h * 0.84 - 9}" width="10" height="9" fill="#c98a3c" ${S}/>`;

const workbench = (w, h) => `
  <rect x="2" y="0" width="${w - 4}" height="${h * 0.42}" rx="1" fill="#39456b" ${S}/>
  <path d="M7 ${h * 0.1}v${h * 0.2}M11 ${h * 0.1}v${h * 0.24}M15 ${h * 0.1}v${h * 0.16}" stroke="#aab4cc" stroke-width="1.5" stroke-linecap="round"/>
  <path d="M${w - 14} ${h * 0.1}l6 ${h * 0.2}M${w - 8} ${h * 0.1}l-6 ${h * 0.2}" stroke="#d2603a" stroke-width="1.5" stroke-linecap="round"/>
  <rect x="0" y="${h * 0.56}" width="${w}" height="4" fill="#a97b4b" ${S}/>
  <path d="M3 ${h * 0.56 + 4}V${h}M${w - 3} ${h * 0.56 + 4}V${h}" stroke="${INK}" stroke-width="2.8"/>
  <path d="M3 ${h * 0.56 + 4}V${h}M${w - 3} ${h * 0.56 + 4}V${h}" stroke="#6b7591" stroke-width="1.3"/>
  <rect x="${w * 0.58}" y="${h * 0.56 - 5}" width="8" height="5" fill="#d2603a" ${S}/>
  <rect x="${w * 0.58 + 2}" y="${h * 0.56 - 7.5}" width="4" height="2.5" fill="#8d97b3" ${S}/>`;

const lift = (w, h) => `
  <ellipse cx="${w / 2}" cy="${h - 1}" rx="${w / 2}" ry="2.6" fill="${INK}" opacity=".35"/>
  <rect x="${w * 0.12}" y="${h * 0.38}" width="5" height="${h * 0.56}" fill="#d2603a" ${S}/>
  <rect x="${w * 0.88 - 5}" y="${h * 0.38}" width="5" height="${h * 0.56}" fill="#d2603a" ${S}/>
  <rect x="0" y="${h * 0.2}" width="${w}" height="${h * 0.24}" rx="1.5" fill="#e0a83a" ${S}/>
  <path d="M3 ${h * 0.27}H${w - 3}" stroke="#f3cf7a" stroke-width="1"/>
  ${[0.2, 0.4, 0.6, 0.8].map((f) => `<path d="M${w * f - 2} ${h * 0.44}l4 -${h * 0.1}" stroke="${INK}" stroke-width="1"/>`).join('')}`;

const lamp = (w, h, floorDrop) => `
  <path d="M${w / 2} 0V${h * 0.55}" stroke="${INK}" stroke-width="1"/>
  <path d="M${w * 0.1} ${h} L${w * 0.3} ${h * 0.55} H${w * 0.7} L${w * 0.9} ${h} Z" fill="#d9b44a" ${S}/>
  <path d="M${w * 0.14} ${h} L${-w * 0.9} ${h + floorDrop} H${w * 1.9} L${w * 0.86} ${h} Z" fill="#ffe9a8" opacity=".07"/>`;

const tyres = (w, h) => `
  ${[0, 1, 2].map((i) => `<rect x="0" y="${h - (i + 1) * (h / 3)}" width="${w}" height="${h / 3}" rx="${h / 6}" fill="#22283a" ${S}/>
    <path d="M${w * 0.2} ${h - (i + 0.5) * (h / 3)}H${w * 0.8}" stroke="#4b5470" stroke-width="1"/>`).join('')}`;

// The sign carries the player's badge, name and colours. Its text is never smaller than 15 pixels.
function sign(w, h, brand, colours, px) {
  const [one, two] = colours;
  const font = h * 0.44;
  return `
  <path d="M${w * 0.18} -${h * 0.5}V0M${w * 0.82} -${h * 0.5}V0" stroke="${INK}" stroke-width="1.2"/>
  <rect width="${w}" height="${h}" rx="${h * 0.18}" fill="${one}" stroke="${INK}" stroke-width="${Math.max(1.3, 2.2 / px)}" stroke-linejoin="round"/>
  <path d="M${h * 0.2} ${h * 0.86}H${w - h * 0.2}" stroke="${two}" stroke-width="${h * 0.07}" stroke-linecap="round"/>
  <path d="M${h * 0.25} ${h * 0.14}H${w - h * 0.25}" stroke="#ffffff" stroke-opacity=".22" stroke-width="${h * 0.05}" stroke-linecap="round"/>
  ${renderLogo(brand.logo, { colours }).replace('<svg ', `<svg x="${h * 0.12}" y="${h * 0.08}" width="${h * 0.78}" height="${h * 0.78}" `)}
  <text x="${h * 0.98}" y="${h * 0.5}" dominant-baseline="central" font-size="${font}" font-weight="800"
    fill="${inkOn(one)}" style="font-family: var(--font-display)">${esc(brand.name)}</text>`;
}

// Returns the whole scene as SVG markup for a box of the given pixel size.
export function garageScene(pxW, pxH, state) {
  const u = pxH / 100;             // one scene unit in pixels
  const W = pxW / u;               // scene width in units; height is always 100
  const colours = brandHexes(state);
  const floorY = 76;
  const cx = W / 2;

  // Sign: sized so its text stays readable however small the scene is.
  const signH = Math.max(15, MIN_SIGN_TEXT_PX / 0.44 / u);
  const textW = state.brand.name.length * signH * 0.44 * 0.62;
  const signW = Math.min(W - 10, signH * 1.15 + textW + signH * 0.3);
  const signY = Math.max(5, signH * 0.4);

  const parts = [];
  parts.push(tiled('garage_wall', 'gWallArt', 0, floorY, W, floorY, colours, () => wall(W, floorY)));
  parts.push(tiled('garage_floor', 'gFloorArt', floorY, 100 - floorY, W, (100 - floorY) * 2, colours, () => floor(W, floorY)));

  const roomy = W > 170;
  const doorW = 46;
  const doorH = floorY - 24;
  if (W > 120) parts.push(piece('garage_door', W - doorW - 6, floorY - doorH, doorW, doorH, colours, door));
  if (roomy) parts.push(piece('garage_shelves', 6, floorY - 46, 26, 46, colours, shelves));
  const benchX = roomy ? 38 : 6;
  const liftW = Math.min(74, W * 0.42);
  const benchW = Math.min(40, cx - liftW / 2 - benchX - 6);
  if (benchW >= 24) parts.push(piece('garage_workbench', benchX, floorY - 34, benchW, 34, colours, workbench));
  if (W > 150) parts.push(piece('garage_tyres', W - doorW - 22, floorY - 13, 12, 15, colours, tyres));

  const lampY = signY + signH + 3;
  const lampGap = Math.max(signW / 2 + 12, liftW * 0.36);
  if (lampY < floorY - 30) {
    for (const lx of [cx - lampGap, cx + lampGap]) {
      if (lx > 8 && lx < W - 8) parts.push(piece('garage_lamp', lx - 6, 0, 12, lampY + 7, colours, (w, h) => lamp(w, h, floorY - lampY)));
    }
  }
  parts.push(piece('garage_lift', cx - liftW / 2, floorY - 4, liftW, 20, colours, lift));
  parts.push(piece('garage_sign', cx - signW / 2, signY, signW, signH, colours, (w, h) => sign(w, h, state.brand, colours, u)));

  const svg = `<svg viewBox="0 0 ${W.toFixed(2)} 100" width="${pxW}" height="${pxH}" preserveAspectRatio="none" role="img" aria-label="${esc(state.brand.name)}">${parts.join('')}</svg>`;
  // Where the sign sits, in pixels, so the edit button can be placed beside it.
  return { svg, sign: { x: (cx - signW / 2) * u, y: signY * u, w: signW * u, h: signH * u }, lift: { x: (cx - liftW / 2) * u, top: (floorY - 0.5) * u, w: liftW * u } };
}
