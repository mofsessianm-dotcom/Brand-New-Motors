// First drawn version of the garage. Built from separate pieces that are arranged to fit any
// shape of window: the wall and floor stretch, the props keep their proportions.
// A supplied file in assets/art/scenes/ replaces the matching piece.
import { artFile, getSvg, recolour } from '../core/assets.js';
import { brandHexes } from '../sim/state.js';
import { renderLogo } from './logo.js';
import { mixHex } from '../data/palette.js';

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
    <linearGradient id="gKick" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2b2f"/><stop offset=".08" stop-color="#1b1c1f"/><stop offset="1" stop-color="#121315"/></linearGradient>
  </defs>
  <rect width="${W}" height="${floorY}" fill="url(#gBrick)"/>
  <rect width="${W}" height="${floorY}" fill="url(#gWallShade)"/>
  ${lamps.map((x) => `<ellipse cx="${x}" cy="${floorY * 0.62}" rx="${floorY * 0.62}" ry="${floorY * 0.55}" fill="url(#gPool)"/>`).join('')}
  <rect y="${floorY - 20}" width="${W}" height="20" fill="url(#gKick)"/>
  <path d="M0 ${floorY - 20}H${W}" stroke="#ffffff" stroke-opacity=".09" stroke-width=".6"/>
  ${Array.from({ length: Math.ceil(W / 30) }, (_, i) => `<path d="M${i * 30 + 15} ${floorY - 19.5}V${floorY}" stroke="#000" stroke-opacity=".45" stroke-width=".5"/>`).join('')}`;

const floor = (W, floorY, lamps) => `
  <defs>
    <linearGradient id="gFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c2d31"/><stop offset=".35" stop-color="#1e1f22"/><stop offset="1" stop-color="#0e0f10"/></linearGradient>
    <radialGradient id="gFloorPool"><stop offset="0" stop-color="#ffe6bd" stop-opacity=".16"/><stop offset="1" stop-color="#ffe6bd" stop-opacity="0"/></radialGradient>
  </defs>
  <rect y="${floorY}" width="${W}" height="${100 - floorY}" fill="url(#gFloor)"/>
  ${lamps.map((x) => `<ellipse cx="${x}" cy="${floorY + 7}" rx="34" ry="7" fill="url(#gFloorPool)"/>`).join('')}
  <path d="M0 ${floorY}H${W}" stroke="#000" stroke-opacity=".7" stroke-width=".8"/>
  <path d="M0 ${floorY + 0.9}H${W}" stroke="#ffffff" stroke-opacity=".06" stroke-width=".5"/>
  <path d="M0 ${floorY + 11}H${W}" stroke="#000" stroke-opacity=".35" stroke-width=".4"/>`;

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

const shelves = (w, h) => `
  <defs><linearGradient id="gUpright" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#55575d"/><stop offset="1" stop-color="#2a2b2f"/></linearGradient></defs>
  <rect x="0" y="0" width="2" height="${h}" fill="url(#gUpright)"/><rect x="${w - 2}" y="0" width="2" height="${h}" fill="url(#gUpright)"/>
  ${[0.28, 0.56, 0.84].map((f) => `<rect x="0" y="${h * f}" width="${w}" height="1.8" fill="#3a3b40"/><path d="M0 ${h * f + 0.2}H${w}" stroke="#ffffff" stroke-opacity=".16" stroke-width=".4"/><rect x="0" y="${h * f + 1.8}" width="${w}" height="1.4" fill="#000" fill-opacity=".35"/>`).join('')}
  ${box(3, h * 0.28 - 8, 9, 8, '#8a6a46')}${box(13.5, h * 0.28 - 6, 8, 6, '#6e5236')}
  ${box(4, h * 0.56 - 7, 11, 7, '#3d4148')}
  <circle cx="${w - 7}" cy="${h * 0.56 - 5}" r="5" fill="#121315"/><circle cx="${w - 7}" cy="${h * 0.56 - 5}" r="2.6" fill="#5a5c62"/><circle cx="${w - 7}" cy="${h * 0.56 - 5}" r="5" fill="none" stroke="#ffffff" stroke-opacity=".08" stroke-width=".6"/>
  ${box(3, h * 0.84 - 6, 7, 6, '#6e5236')}${box(11, h * 0.84 - 9, 10, 9, '#8a6a46')}`;

const workbench = (w, h) => {
  const holes = [];
  for (let yy = 3; yy < h * 0.4; yy += 3) for (let xx = 4; xx < w - 3; xx += 3) holes.push(`<circle cx="${xx}" cy="${yy}" r=".35" fill="#000" fill-opacity=".45"/>`);
  return `<defs><linearGradient id="gTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6644"/><stop offset="1" stop-color="#5a4029"/></linearGradient></defs>
  <rect x="2" y="0" width="${w - 4}" height="${h * 0.44}" rx=".8" fill="#2a2b2f"/>${holes.join('')}
  <path d="M7 ${h * 0.08}v${h * 0.22}M11 ${h * 0.08}v${h * 0.26}M15 ${h * 0.08}v${h * 0.18}" stroke="#b9bdc4" stroke-width="1.3" stroke-linecap="round"/>
  <path d="M${w - 14} ${h * 0.08}l6 ${h * 0.22}M${w - 8} ${h * 0.08}l-6 ${h * 0.22}" stroke="#c8372d" stroke-width="1.3" stroke-linecap="round"/>
  <rect x="0" y="${h * 0.56}" width="${w}" height="3.6" rx=".6" fill="url(#gTop)"/><path d="M.5 ${h * 0.56 + 0.4}H${w - 0.5}" stroke="#ffffff" stroke-opacity=".22" stroke-width=".4"/>
  <rect x="2.4" y="${h * 0.56 + 3.6}" width="2.2" height="${h * 0.44 - 3.6}" fill="#3a3b40"/><rect x="${w - 4.6}" y="${h * 0.56 + 3.6}" width="2.2" height="${h * 0.44 - 3.6}" fill="#3a3b40"/>
  <rect x="${w * 0.58}" y="${h * 0.56 - 4.6}" width="8" height="4.6" rx=".5" fill="#9e2b24"/><rect x="${w * 0.58}" y="${h * 0.56 - 4.6}" width="8" height="1.2" rx=".5" fill="#ffffff" fill-opacity=".18"/>`;
};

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

// The sign: a backlit panel in the brand's colours, carrying its badge and name. Its text is never smaller than 15 pixels.
function sign(w, h, brand, colours, px) {
  const [one, two] = colours;
  const font = h * 0.44;
  return `
  <defs><radialGradient id="gHalo"><stop offset="0" stop-color="${one}" stop-opacity=".38"/><stop offset="1" stop-color="${one}" stop-opacity="0"/></radialGradient>
    <linearGradient id="gSignFace" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26272b"/><stop offset="1" stop-color="#111214"/></linearGradient></defs>
  <ellipse cx="${w / 2}" cy="${h / 2}" rx="${w * 0.75}" ry="${h * 1.6}" fill="url(#gHalo)"/>
  <path d="M${w * 0.18} -${h * 0.5}V0M${w * 0.82} -${h * 0.5}V0" stroke="#0b0c0d" stroke-width=".9"/>
  <rect width="${w}" height="${h}" rx="${h * 0.16}" fill="url(#gSignFace)" stroke="${one}" stroke-width="${Math.max(1, 1.6 / px)}"/>
  <rect x="${h * 0.08}" y="${h * 0.08}" width="${w - h * 0.16}" height="${h * 0.84}" rx="${h * 0.11}" fill="none" stroke="#ffffff" stroke-opacity=".08" stroke-width=".5"/>
  <path d="M${h * 0.98} ${h * 0.84}H${w - h * 0.3}" stroke="${two}" stroke-opacity=".7" stroke-width="${h * 0.04}" stroke-linecap="round"/>
  ${renderLogo(brand.logo, { colours }).replace('<svg ', `<svg x="${h * 0.12}" y="${h * 0.11}" width="${h * 0.78}" height="${h * 0.78}" `)}
  <text x="${h * 0.98}" y="${h * 0.48}" dominant-baseline="central" font-size="${font}" font-weight="800"
    fill="#f4f1ea" style="font-family: var(--font-display)">${esc(brand.name)}</text>`;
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
  if (W > 120) parts.push(piece('garage_door', W - doorW - 6, floorY - doorH, doorW, doorH, colours, door));
  if (roomy) parts.push(piece('garage_shelves', 6, floorY - 46, 26, 46, colours, shelves));
  const benchX = roomy ? 38 : 6;
  const benchW = Math.min(40, cx - liftW / 2 - benchX - 6);
  if (benchW >= 24) parts.push(piece('garage_workbench', benchX, floorY - 34, benchW, 34, colours, workbench));
  if (W > 150) parts.push(piece('garage_tyres', W - doorW - 22, floorY - 13, 12, 15, colours, tyres));

  for (const lx of lampXs) parts.push(piece('garage_lamp', lx - 6, 0, 12, lampY + 7, colours, (w, h) => lamp(w, h, floorY - lampY)));
  parts.push(piece('garage_lift', cx - liftW / 2, floorY - 4, liftW, 20, colours, (w, h) => lift(w, h, mixHex(colours[0], '#2a2b2f', 0.25))));
  parts.push(piece('garage_sign', cx - signW / 2, signY, signW, signH, colours, (w, h) => sign(w, h, state.brand, colours, u)));

  const svg = `<svg viewBox="0 0 ${W.toFixed(2)} 100" width="${pxW}" height="${pxH}" preserveAspectRatio="none" role="img" aria-label="${esc(state.brand.name)}">${parts.join('')}</svg>`;
  // Where the sign sits, in pixels, so the edit button can be placed beside it.
  return { svg, sign: { x: (cx - signW / 2) * u, y: signY * u, w: signW * u, h: signH * u }, lift: { x: (cx - liftW / 2) * u, top: (floorY - 0.5) * u, w: liftW * u } };
}
