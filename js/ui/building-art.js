// Company buildings: first code-drawn versions of the `building_<id>` art slots, one picture per building
// that grows with each level (level 0 is the empty plot with a marked-out outline). Drawn at dusk like the
// other scenes, with the brand's colours on signs and trim and its badge on the showroom and headquarters.
// A supplied assets/art/scenes/building_<id>_<level>.svg (brand markers recoloured) or .webp/.png is shown
// instead. Pure: returns markup.
import { artFile, getSvg, recolour } from '../core/assets.js';
import { mixHex } from '../data/palette.js';
import { renderLogo } from './logo.js';

let serial = 0;
const W = 200; const H = 120; const GROUND = 96;

// Rows of windows in a rectangle; `lit` is the share that glow.
function windows(x, y, w, h, cols, rows, { lit = 0.7, seed = 1, glow = '#ffd58a', dark = '#1a2230', pad = 2 } = {}) {
  let out = '';
  const cw = (w - pad * (cols + 1)) / cols; const rh = (h - pad * (rows + 1)) / rows;
  let n = seed;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      n = (n * 9301 + 49297) % 233280;
      const on = n / 233280 < lit;
      out += `<rect x="${(x + pad + c * (cw + pad)).toFixed(1)}" y="${(y + pad + r * (rh + pad)).toFixed(1)}" width="${cw.toFixed(1)}" height="${rh.toFixed(1)}" rx=".6" fill="${on ? glow : dark}"${on ? ' fill-opacity=".92"' : ''}/>`;
    }
  }
  return out;
}

// The empty plot: a marked-out outline and a stake, so the player can see what goes there.
function plot(outline) {
  return `<g opacity=".55"><path d="${outline}" fill="none" stroke="#9aa6b8" stroke-width="1.2" stroke-dasharray="4 3"/></g>
    <g><rect x="179" y="${GROUND - 22}" width="2.4" height="22" fill="#6b5a44"/><rect x="170" y="${GROUND - 30}" width="21" height="12" rx="1.5" fill="#2b313c" stroke="#9aa6b8" stroke-width=".8"/>
    <path d="M175 ${GROUND - 24}h11M175 ${GROUND - 21.5}h7" stroke="#9aa6b8" stroke-width="1" stroke-linecap="round"/></g>`;
}

const badgeAt = (logo, colours, x, y, size) => (logo ? renderLogo(logo, { colours }).replace('<svg ', `<svg x="${x}" y="${y}" width="${size}" height="${size}" `) : '');

function designStudio(tier, one, two, u) {
  if (!tier) return plot(`M40 ${GROUND}V66H150V${GROUND}`);
  const wide = tier >= 3 ? 150 : tier >= 2 ? 130 : 110; const x = (W - wide) / 2;
  const top = tier >= 2 ? 52 : 64;
  let g = `<rect x="${x}" y="${top}" width="${wide}" height="${GROUND - top}" fill="url(#${u}wall)"/>`;
  g += `<rect x="${x}" y="${top}" width="${wide}" height="3" fill="${one}"/>`;
  // The ground-floor glass with a clay model on its stand.
  g += `<rect x="${x + 8}" y="${GROUND - 26}" width="${wide - 16}" height="22" fill="#9ec3e6" fill-opacity=".22" stroke="#cfe2f5" stroke-opacity=".5" stroke-width=".8"/>`;
  g += `<path d="M${W / 2 - 22} ${GROUND - 8}c2-6 8-9 16-9h12c6 0 11 3 15 7l4 2h-47z" fill="#b98a62"/><rect x="${W / 2 - 18}" y="${GROUND - 8}" width="36" height="3" fill="#4a4f59"/>`;
  if (tier >= 2) g += windows(x + 4, top + 5, wide - 8, GROUND - top - 34, tier >= 3 ? 9 : 7, 1, { lit: 0.8, seed: 3 });
  if (tier >= 3) g += `<rect x="${x + wide - 30}" y="${top - 14}" width="26" height="14" fill="url(#${u}wall)"/><rect x="${x + wide - 27}" y="${top - 11}" width="20" height="8" fill="#ffd58a" fill-opacity=".85"/>`;
  g += `<rect x="${x + 6}" y="${top + 1}" width="22" height="2" fill="${two}" fill-opacity=".8"/>`;
  return g;
}

function provingGround(tier, one, two, u) {
  if (!tier) return plot(`M20 ${GROUND - 2}C40 ${GROUND - 18} 160 ${GROUND - 18} 180 ${GROUND - 2}`);
  let g = `<path d="M10 ${GROUND + 1}C30 ${GROUND - 16} 170 ${GROUND - 16} 190 ${GROUND + 1}Z" fill="#2f3540"/>`;
  g += `<path d="M14 ${GROUND}C34 ${GROUND - 13} 166 ${GROUND - 13} 186 ${GROUND}" fill="none" stroke="#e8edf4" stroke-opacity=".55" stroke-width=".8" stroke-dasharray="5 4"/>`;
  if (tier >= 2) g += `<path d="M30 ${GROUND - 4}C60 ${GROUND - 34} 140 ${GROUND - 34} 170 ${GROUND - 4}" fill="none" stroke="#3a414d" stroke-width="7"/><path d="M30 ${GROUND - 4}C60 ${GROUND - 34} 140 ${GROUND - 34} 170 ${GROUND - 4}" fill="none" stroke="${one}" stroke-opacity=".6" stroke-width="1"/>`;
  // The control tower.
  const th = tier >= 3 ? 44 : 30;
  g += `<rect x="92" y="${GROUND - th - 10}" width="16" height="${th}" fill="url(#${u}wall)"/><rect x="88" y="${GROUND - th - 18}" width="24" height="9" rx="1" fill="#9ec3e6" fill-opacity=".4" stroke="#cfe2f5" stroke-opacity=".6" stroke-width=".7"/>`;
  g += `<rect x="86" y="${GROUND - th - 20}" width="28" height="2.5" fill="${one}"/>`;
  if (tier >= 3) for (const lx of [30, 60, 140, 170]) g += `<rect x="${lx}" y="${GROUND - 46}" width="1.6" height="36" fill="#5b6472"/><circle cx="${lx + 0.8}" cy="${GROUND - 46}" r="2.4" fill="#fff4cf"/>`;
  // A test car on the road.
  g += `<rect x="40" y="${GROUND - 12}" width="16" height="5" rx="2" fill="${two}"/><circle cx="44" cy="${GROUND - 7}" r="1.8" fill="#14171c"/><circle cx="52" cy="${GROUND - 7}" r="1.8" fill="#14171c"/>`;
  return g;
}

function showroom(tier, one, two, u, logo, colours) {
  if (!tier) return plot(`M45 ${GROUND}V60H155V${GROUND}`);
  const wide = tier >= 3 ? 156 : tier >= 2 ? 136 : 112; const x = (W - wide) / 2;
  const top = tier >= 2 ? 46 : 58;
  let g = `<rect x="${x}" y="${top}" width="${wide}" height="${GROUND - top}" fill="#9ec3e6" fill-opacity=".2" stroke="#d7e7f6" stroke-opacity=".7" stroke-width="1"/>`;
  for (let i = 1; i < 6; i += 1) g += `<line x1="${x + (wide * i) / 6}" y1="${top}" x2="${x + (wide * i) / 6}" y2="${GROUND}" stroke="#d7e7f6" stroke-opacity=".35" stroke-width=".6"/>`;
  if (tier >= 2) g += `<line x1="${x}" y1="${(top + GROUND) / 2}" x2="${x + wide}" y2="${(top + GROUND) / 2}" stroke="#d7e7f6" stroke-opacity=".45" stroke-width=".8"/>`;
  // Cars on show, lit from above.
  const cars = tier >= 3 ? 3 : 2;
  for (let i = 0; i < cars; i += 1) {
    const cx = x + (wide * (i + 1)) / (cars + 1);
    g += `<ellipse cx="${cx}" cy="${GROUND - 2}" rx="15" ry="2.5" fill="#fff" fill-opacity=".14"/><path d="M${cx - 13} ${GROUND - 4}c1-4 5-7 11-7h5c4 0 8 2 10 5l1 2z" fill="${i % 2 ? two : one}"/>`;
    g += `<circle cx="${cx - 7}" cy="${GROUND - 3.5}" r="2" fill="#14171c"/><circle cx="${cx + 7}" cy="${GROUND - 3.5}" r="2" fill="#14171c"/>`;
  }
  // The sign: a band in the brand colour with the badge.
  g += `<rect x="${x - 3}" y="${top - 9}" width="${wide + 6}" height="9" fill="${mixHex(one, '#0c0d0f', 0.25)}"/>${badgeAt(logo, colours, W / 2 - 7, top - 15, 14)}`;
  if (tier >= 3) g += `<path d="M${x + 8} ${top - 9}L${x - 14} 0H${x + 4}Z M${x + wide - 8} ${top - 9}L${x + wide + 14} 0H${x + wide - 4}Z" fill="url(#${u}beam)"/>`;
  return g;
}

function windTunnel(tier, one, two, u) {
  if (!tier) return plot(`M30 ${GROUND}V70H170V${GROUND}`);
  const len = tier >= 3 ? 132 : tier >= 2 ? 118 : 100; const x = 16;
  let g = `<rect x="${x}" y="${GROUND - 30}" width="${len}" height="30" rx="2" fill="url(#${u}wall)"/>`;
  g += `<path d="M${x} ${GROUND - 30}Q${x + len / 2} ${GROUND - 44} ${x + len} ${GROUND - 30}" fill="${mixHex('#4a5260', one, 0.2)}"/>`;
  g += windows(x + 30, GROUND - 24, len - 40, 10, Math.round(len / 18), 1, { lit: 0.6, seed: 5 });
  // The big fan at the end.
  const r = tier >= 3 ? 23 : tier >= 2 ? 21 : 18; const fx = x + len + r - 2; const fy = GROUND - r - 2;
  g += `<circle cx="${fx}" cy="${fy}" r="${r}" fill="#262b33" stroke="${one}" stroke-width="2"/>`;
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI) / 3;
    g += `<path d="M${fx} ${fy}L${(fx + Math.cos(a) * (r - 3)).toFixed(1)} ${(fy + Math.sin(a) * (r - 3)).toFixed(1)}L${(fx + Math.cos(a + 0.45) * (r - 4)).toFixed(1)} ${(fy + Math.sin(a + 0.45) * (r - 4)).toFixed(1)}Z" fill="#8792a3"/>`;
  }
  g += `<circle cx="${fx}" cy="${fy}" r="3" fill="${two}"/>`;
  // Smoke lines over a car inside the glass test section.
  g += `<rect x="${x + 8}" y="${GROUND - 24}" width="18" height="18" fill="#9ec3e6" fill-opacity=".25"/>`;
  for (let i = 0; i < 3; i += 1) g += `<path d="M${x + 9} ${GROUND - 20 + i * 4}q8 -2 16 0" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".7"/>`;
  return g;
}

function academy(tier, one, two, u) {
  if (!tier) return plot(`M50 ${GROUND}V58H150V${GROUND}`);
  const floors = tier + 1; const fh = 14; const top = GROUND - floors * fh;
  const wide = tier >= 3 ? 120 : 100; const x = (W - wide) / 2;
  let g = `<rect x="${x}" y="${top}" width="${wide}" height="${GROUND - top}" fill="#7a5545"/>`;
  g += `<rect x="${x}" y="${top}" width="${wide}" height="${GROUND - top}" fill="url(#${u}shade)"/>`;
  g += windows(x + 4, top + 3, wide - 8, Math.max(11, GROUND - top - 21), 6, Math.max(1, floors - 1), { lit: 0.75, seed: 7, pad: 3 });
  g += `<path d="M${x - 4} ${top}L${W / 2} ${top - 12}L${x + wide + 4} ${top}Z" fill="#4a3a33"/>`;
  g += `<rect x="${W / 2 - 8}" y="${GROUND - 18}" width="16" height="18" fill="#2a1e1a"/><rect x="${W / 2 - 6}" y="${GROUND - 16}" width="12" height="16" fill="#ffd58a" fill-opacity=".7"/>`;
  // The flag in the brand colours.
  g += `<rect x="${x + wide - 6}" y="${top - 28}" width="1.4" height="28" fill="#c9ced6"/><path d="M${x + wide - 4.6} ${top - 28}h14l-3 4 3 4h-14z" fill="${one}"/><path d="M${x + wide - 4.6} ${top - 24}h11" stroke="${two}" stroke-width="1.6"/>`;
  return g;
}

function headquarters(tier, one, two, u, logo, colours) {
  if (!tier) return plot(`M78 ${GROUND}V40H122V${GROUND}`);
  const floors = [0, 5, 8, 11][tier]; const fh = 7; const top = GROUND - floors * fh;
  const wide = tier >= 3 ? 52 : 44; const x = (W - wide) / 2;
  let g = `<rect x="${x}" y="${top}" width="${wide}" height="${GROUND - top}" fill="url(#${u}wall)"/>`;
  g += `<rect x="${x}" y="${top}" width="${wide * 0.32}" height="${GROUND - top}" fill="#fff" fill-opacity=".06"/>`;
  g += windows(x + 3, top + 4, wide - 6, GROUND - top - 12, 5, floors, { lit: 0.72, seed: 11, pad: 1.6 });
  g += `<rect x="${x}" y="${top}" width="${wide}" height="2.5" fill="${one}"/>`;
  // Wings either side from level 2.
  if (tier >= 2) for (const side of [-1, 1]) {
    const wx = side < 0 ? x - 34 : x + wide; const wt = GROUND - 26;
    g += `<rect x="${wx}" y="${wt}" width="34" height="26" fill="url(#${u}wall)"/>` + windows(wx + 2, wt + 3, 30, 18, 4, 2, { lit: 0.65, seed: side < 0 ? 13 : 17, pad: 1.6 });
  }
  // The badge on top, lit.
  g += `<circle cx="${W / 2}" cy="${top - 9}" r="11" fill="#fff4cf" fill-opacity=".12"/>${badgeAt(logo, colours, W / 2 - 8, top - 17, 16)}`;
  g += `<rect x="${W / 2 - 14}" y="${GROUND - 10}" width="28" height="10" fill="#ffd58a" fill-opacity=".55"/><rect x="${W / 2 - 16}" y="${GROUND - 12}" width="32" height="2" fill="${two}" fill-opacity=".8"/>`;
  return g;
}

const DRAW = { design_studio: designStudio, proving_ground: provingGround, showroom, wind_tunnel: windTunnel, academy, headquarters };

/**
 * A building's picture.
 * @param id       a building id from BUILDING_IDS
 * @param tier     0 (not built) to 3
 * @param colours  the brand colours (hex)
 * @param logo     the brand logo, for the showroom sign and the badge on the headquarters
 */
export function buildingArt(id, tier, { colours = ['#f76b15', '#f4f6fa'], logo = null } = {}) {
  const name = `building_${id}_${tier}`;
  const svg = getSvg('scenes', name);
  if (svg) return recolour(svg, colours[0], colours[1]);
  const file = artFile('scenes', name);
  if (file) return `<img src="${file.path}" alt="" draggable="false" class="building-art">`;
  serial += 1;
  const u = `bd${serial}`;
  const [one, two] = colours;
  let body = DRAW[id] ? DRAW[id](tier, one, two, u, logo, colours) : '';
  // Most buildings are drawn a little larger, standing on the ground line; the tall headquarters and the wide track are not.
  const grow = { design_studio: 1.18, showroom: 1.12, academy: 1.15 }[id];
  if (tier && grow) body = `<g transform="translate(100 ${GROUND}) scale(${grow}) translate(-100 -${GROUND})">${body}</g>`;
  // A built building gets a warm glow on the ground, a pavement, street lamps and a few shrubs.
  const front = tier ? `<ellipse cx="100" cy="${GROUND + 2}" rx="80" ry="9" fill="#ffcf7a" fill-opacity=".1"/>
    <rect y="${GROUND + 6}" width="${W}" height="3" fill="#2a2f38"/>
    ${[12, 188].map((lx) => `<rect x="${lx - 0.7}" y="${GROUND - 26}" width="1.4" height="32" fill="#59616e"/><path d="M${lx - 0.7} ${GROUND - 26}h4" stroke="#59616e" stroke-width="1.2"/><circle cx="${lx + 3.6}" cy="${GROUND - 25}" r="1.6" fill="#fff4cf"/><circle cx="${lx + 3.6}" cy="${GROUND - 25}" r="6" fill="#fff4cf" fill-opacity=".12"/>`).join('')}
    ${[24, 34, 166, 176].map((sx, i) => `<ellipse cx="${sx}" cy="${GROUND + 1}" rx="${4 + (i % 2)}" ry="3.2" fill="#24402f"/><ellipse cx="${sx - 1}" cy="${GROUND}" rx="2.2" ry="1.4" fill="#3d6b4d" fill-opacity=".7"/>`).join('')}` : '';
  return `<svg viewBox="0 0 ${W} ${H}" class="building-art" aria-hidden="true" preserveAspectRatio="xMidYMax slice">
    <defs><linearGradient id="${u}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2233"/><stop offset=".7" stop-color="#3a3346"/><stop offset="1" stop-color="#6b4a4a"/></linearGradient>
      <linearGradient id="${u}wall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5d6676"/><stop offset="1" stop-color="#3a414d"/></linearGradient>
      <linearGradient id="${u}shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
      <linearGradient id="${u}beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff4cf" stop-opacity=".22"/><stop offset="1" stop-color="#fff4cf" stop-opacity="0"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#${u}sky)"/>
    <circle cx="168" cy="22" r="7" fill="#f6e7c8" fill-opacity=".8"/>
    <path d="M0 ${GROUND - 14}h18v-8h12v8h20v-4h16v4H${W}V${GROUND}H0z" fill="#232836" fill-opacity=".8"/>
    <rect y="${GROUND}" width="${W}" height="${H - GROUND}" fill="#1c2027"/><rect y="${GROUND}" width="${W}" height="1" fill="#fff" fill-opacity=".08"/>
    ${body}
    ${front}
  </svg>`;
}
