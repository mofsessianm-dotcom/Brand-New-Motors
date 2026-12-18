// Pictures for the hub's doors. Three show the player's own brand: the badge, the newest car and a
// wheel; the rest are small code-drawn scenes in the brand colour. A supplied icon file for a screen
// (assets/art/icons/<name>.svg) is shown instead of its picture.
import { mixHex } from '../data/palette.js';
import { renderCar, renderWheel } from './car.js';
import { renderLogo } from './logo.js';

let serial = 0;
const wrap = (inner) => `<svg viewBox="0 0 64 44" aria-hidden="true">${inner}</svg>`;
const fit = (svg) => svg.replace('<svg ', '<svg x="0" y="0" width="64" height="44" ');

const DRAW = {
  factory: (u, [one]) => wrap(`<defs><linearGradient id="${u}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4c52"/><stop offset="1" stop-color="#1f2023"/></linearGradient></defs>
    <path d="M44 10h5v12h-5z" fill="#2b2c30"/><circle cx="47" cy="7" r="2.6" fill="#8a8c91" fill-opacity=".45"/><circle cx="51" cy="3.6" r="2" fill="#8a8c91" fill-opacity=".3"/>
    <path d="M6 40V22l9-7v7l9-7v7l9-7v7l9-7v25z" fill="url(#${u}w)"/>
    <path d="M6 22l9-7M15 22l9-7M24 22l9-7M33 22l9-7" stroke="#fff" stroke-opacity=".25" stroke-width=".8"/>
    ${[10, 19, 28, 37].map((x) => `<rect x="${x}" y="27" width="5" height="4" rx=".6" fill="${one}"/><rect x="${x}" y="27" width="5" height="1.2" fill="#fff" fill-opacity=".35"/>`).join('')}
    <rect x="22" y="33" width="8" height="7" fill="#111214"/><path d="M4 40h52" stroke="#000" stroke-opacity=".6" stroke-width="1.2"/>`),
  track: (u, [one]) => wrap(`<path d="M2 38C14 38 16 22 30 22s18 12 32 12" fill="none" stroke="#2c2e33" stroke-width="9" stroke-linecap="round"/>
    <path d="M2 38C14 38 16 22 30 22s18 12 32 12" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".7" stroke-dasharray="3 3"/>
    <path d="M2 43C15 43 18 27 30 27s18 12 32 12" fill="none" stroke="#c8372d" stroke-width="1.6" stroke-dasharray="2.5 2.5"/>
    <path d="M44 22V3" stroke="#c9ccd2" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M44.6 3h12l-1.6 4 1.6 4h-12z" fill="#f2efe8"/>${[0, 1, 2, 3].map((i) => `<rect x="${44.6 + i * 3}" y="${3 + (i % 2) * 4}" width="3" height="4" fill="#111214"/>`).join('')}
    <circle cx="20" cy="30" r="2.2" fill="${one}"/>`),
  market: (u, [one]) => wrap(`<defs><linearGradient id="${u}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a6d74"/><stop offset="1" stop-color="#34363b"/></linearGradient></defs>
    <path d="M6 30c-2-8 6-14 12-12 4-6 14-6 16 0 6-2 12 0 12 6 6 2 8 10 2 13-6 3-14 0-20 2-8 2-20 0-22-9z" fill="url(#${u}m)"/>
    <path d="M18 18l3 10 10 2 8-6" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width=".8" stroke-dasharray="1.6 1.6"/>
    ${[[18, 18], [21, 28], [39, 24]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#e6e2da"/>`).join('')}
    <path d="M31 29.5c-3.2-3.6-5-6-5-8.2a5 5 0 0 1 10 0c0 2.2-1.8 4.6-5 8.2z" fill="${one}"/><circle cx="31" cy="21.3" r="1.8" fill="#111214"/>
    <ellipse cx="31" cy="31" rx="3" ry=".9" fill="#000" fill-opacity=".45"/>`),
  marketing: (u, [one, two]) => wrap(`<defs><linearGradient id="${u}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${mixHex(one, '#ffffff', 0.2)}"/><stop offset="1" stop-color="${mixHex(one, '#000000', 0.45)}"/></linearGradient></defs>
    <path d="M22 30v12M42 30v12" stroke="#3a3c41" stroke-width="2.2"/>
    <rect x="8" y="5" width="48" height="26" rx="1.6" fill="#111214"/><rect x="10" y="7" width="44" height="22" fill="url(#${u}b)"/>
    <path d="M16 22c4-5 10-6 15-6s9 3 12 6z" fill="${two}" fill-opacity=".85"/><circle cx="22" cy="22.6" r="2" fill="#111214"/><circle cx="38" cy="22.6" r="2" fill="#111214"/>
    <path d="M10 7l14 22" stroke="#fff" stroke-opacity=".12" stroke-width="10"/>
    <path d="M14 3l4 4M50 3l-4 4" stroke="#e9b84d" stroke-width="1.4" stroke-linecap="round"/>`),
  research: (u, [one]) => wrap(`<defs><radialGradient id="${u}g"><stop offset="0" stop-color="${one}" stop-opacity=".55"/><stop offset="1" stop-color="${one}" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="32" cy="32" rx="22" ry="12" fill="url(#${u}g)"/>
    <path d="M27 5h10M28.5 5v11L18 36a3 3 0 0 0 2.7 4.3h22.6A3 3 0 0 0 46 36L35.5 16V5" fill="#ffffff" fill-opacity=".08" stroke="#c9ccd2" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M22.6 28h18.8L46 36a3 3 0 0 1-2.7 4.3H20.7A3 3 0 0 1 18 36z" fill="${one}"/>
    <path d="M23 29h18" stroke="#fff" stroke-opacity=".45" stroke-width=".8"/>
    <circle cx="28" cy="34" r="1.4" fill="#fff" fill-opacity=".6"/><circle cx="35" cy="31.5" r="1" fill="#fff" fill-opacity=".6"/><circle cx="33" cy="22" r="1.2" fill="${one}" fill-opacity=".7"/>`),
  money: (u, [one]) => wrap(`<defs><linearGradient id="${u}c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8882a"/><stop offset=".45" stop-color="#f2d27a"/><stop offset="1" stop-color="#8a6418"/></linearGradient></defs>
    ${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="18" cy="${38 - i * 4}" rx="10" ry="3" fill="url(#${u}c)"/><path d="M8 ${38 - i * 4}v1.6a10 3 0 0 0 20 0V${38 - i * 4}" fill="#6e4e12"/>`).join('')}
    <ellipse cx="18" cy="22" rx="10" ry="3" fill="url(#${u}c)"/><ellipse cx="18" cy="22" rx="6" ry="1.6" fill="none" stroke="#6e4e12" stroke-width=".7"/>
    <path d="M34 36l7-8 6 4 11-14" fill="none" stroke="${one}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M53 18h5v5" fill="none" stroke="${one}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`),
};

/**
 * The picture for a door, or null where a supplied icon should show instead.
 * @param id       the screen id
 * @param colours  the brand colours [one, two]
 * @param logo     the brand logo
 * @param design   the car to show on the Design door
 */
export function doorArt(id, { colours, logo, design }) {
  serial += 1;
  const u = `dr${serial}`;
  if (id === 'brand') return wrap(renderLogo(logo, { colours }).replace('<svg ', '<svg x="11" y="0" width="42" height="42" '));
  if (id === 'design') return wrap(fit(renderCar(design, { colours, fit: true, ground: false })));
  if (id === 'parts') return wrap(`${renderWheel('five').replace('<svg ', '<svg x="4" y="1" width="42" height="42" ')}<path d="M48 10l9 9M52 6l9 9" stroke="#c9ccd2" stroke-width="2.6" stroke-linecap="round"/><path d="M50 21l-6 6" stroke="#8a6644" stroke-width="3.4" stroke-linecap="round"/>`);
  const draw = DRAW[id];
  return draw ? draw(u, colours) : null;
}
